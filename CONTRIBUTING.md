# Contributing

Use Node 22+. Run `npm ci` and `npm run check`. The browser example installs a freshly built tarball into `.demo/`; never alias its package import back to source. This catches missing exports and packaging mistakes.

Keep core free of runtime dependencies and platform imports. React belongs in the optional `/react` entry. Snapshot references must remain stable until a change and every exposed object must be immutable.

For new diagnostics fields, consider whether the value can contain a payload, credential, customer identifier or free-text exception. Reports are explicitly allowlisted, not recursively scrubbed. Add a test that tries to export the unwanted value.

Keep tests focused on consumer-visible behavior, including retention, counts, errors and subscription isolation. Do not introduce queue execution into the observer.
