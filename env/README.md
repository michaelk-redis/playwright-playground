# Env files

Keep credentials in an ignored env file or in your shell. The default `dev` environment
reads `.env.dev` first, then `.env` for missing values. Set `ENVIRONMENT=<name>` to
read `.env.<name>`. Shell variables take priority.
