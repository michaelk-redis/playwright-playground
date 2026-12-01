import {
    test,
    type APIRequestContext,
    type APIResponse,
} from '@playwright/test';
import { logger } from '@helpers/logger';

type FetchArgs = Parameters<APIRequestContext['fetch']>;
type FetchOptions = NonNullable<FetchArgs[1]>;

const sensitiveKey =
    /password|passwd|token|secret|authorization|cookie|api[-_]?key|username|email|credential|session/i;
let nextRequestId = 0;

function jsonForLog(value: unknown): string {
    return JSON.stringify(value, (key, field: unknown): unknown =>
        sensitiveKey.test(key) ? '[redacted]' : field
    );
}

function requestPath(
    target: string,
    params: FetchOptions['params'],
    baseURL?: string
): string {
    const url = new URL(target, baseURL ?? 'http://localhost');
    if (typeof params === 'string' || params instanceof URLSearchParams) {
        for (const [key, value] of new URLSearchParams(params)) {
            url.searchParams.append(key, value);
        }
    } else {
        for (const [key, value] of Object.entries(params ?? {})) {
            url.searchParams.append(key, String(value));
        }
    }
    for (const key of Array.from(url.searchParams.keys())) {
        if (sensitiveKey.test(key)) url.searchParams.set(key, '[redacted]');
    }
    return url.pathname + url.search;
}

function requestPayload(target: FetchArgs[0], options: FetchOptions): string {
    if (options.multipart) return '[multipart body omitted]';
    if (options.form) {
        const form = options.form;
        return jsonForLog(
            form instanceof FormData ? Object.fromEntries(form) : form
        );
    }
    let data: unknown = options.data;
    if (data === undefined && typeof target !== 'string') {
        data = target.postDataBuffer() ?? undefined;
    }
    if (data === undefined) return '[empty]';
    if (typeof data === 'string' || Buffer.isBuffer(data)) {
        const parsed: unknown = JSON.parse(data.toString());
        return jsonForLog(parsed);
    }
    return jsonForLog(data);
}

async function responsePayload(response: APIResponse): Promise<string> {
    if (!/\bjson\b/i.test(response.headers()['content-type'] ?? '')) {
        return '[empty or non-JSON body]';
    }
    try {
        return jsonForLog(await response.json());
    } catch {
        return '[unreadable JSON body]';
    }
}

async function attachPayload(
    call: string,
    name: string,
    payload: string
): Promise<void> {
    await test.step(name, async (step) => {
        let body = payload;
        let contentType = 'text/plain';
        try {
            body = JSON.stringify(JSON.parse(payload), null, 2);
            contentType = 'application/json';
        } catch {
            // Empty, omitted, and unreadable bodies already have a text description.
        }
        await step.attach(`${call} — ${name}`, { body, contentType });
    });
}

async function logResponse(call: string, response: APIResponse): Promise<void> {
    const status = response.status();
    const body = await responsePayload(response);
    const message = `${call} response ${status}: ${body}`;
    if (status >= 400) logger.error(message);
    else logger.info(message);
    await attachPayload(call, `Response HTTP ${status}`, body);
}

export function withRequestLogging(
    context: APIRequestContext,
    baseURL?: string
): APIRequestContext {
    async function fetch<T>(
        target: FetchArgs[0],
        options: FetchOptions = {}
    ): Promise<APIResponse<T>> {
        const id = ++nextRequestId;
        const method =
            options.method ??
            (typeof target === 'string' ? 'GET' : target.method());
        let path = '[unavailable URL]';
        let payload = '[unreadable or non-JSON body]';
        try {
            path = requestPath(
                typeof target === 'string' ? target : target.url(),
                options.params,
                baseURL
            );
            payload = requestPayload(target, options);
        } catch {
            // Logging must not change how Playwright handles the original input.
        }
        const call = `API #${id} ${method} ${path}`;
        return test.step(call, async () => {
            logger.info(`${call} request: ${payload}`);
            await attachPayload(call, 'Request payload', payload);
            let response: APIResponse<T>;
            try {
                response = await context.fetch<T>(target, options);
            } catch (error) {
                logger.error(
                    `${call} failed before Playwright returned a response.`
                );
                throw error;
            }
            await logResponse(call, response);
            return response;
        });
    }

    function verb(method: string): APIRequestContext['get'] {
        return (url, options) => fetch(url, { ...options, method });
    }
    return {
        fetch,
        get: verb('GET'),
        post: verb('POST'),
        patch: verb('PATCH'),
        put: verb('PUT'),
        delete: verb('DELETE'),
        head: verb('HEAD'),
        tracing: context.tracing,
        addCookies: context.addCookies.bind(context),
        clearCookies: context.clearCookies.bind(context),
        cookies: context.cookies.bind(context),
        storageState: context.storageState.bind(context),
        dispose: context.dispose.bind(context),
        [Symbol.asyncDispose]: () => context[Symbol.asyncDispose](),
    };
}
