export const logger = {
    info(message: string): void {
        process.stdout.write(`${new Date().toISOString()} [INFO] ${message}\n`);
    },
    error(message: string): void {
        process.stderr.write(
            `${new Date().toISOString()} [ERROR] ${message}\n`
        );
    },
};
