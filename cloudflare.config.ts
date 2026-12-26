import { bindings, defineConfig } from "cf/config";

/**
 * Environments are selected through ctx.mode and the cf --mode flag.
 * @see https://developers.cloudflare.com/cf/projects/cloudflare-config/#select-a-mode
 */
export default defineConfig((ctx) => {
    switch (ctx.mode) {
        case "staging": {
            return {
                worker: {
                    name: "bento-web-staging",
                    compatibilityDate: "2025-06-14",
                    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
                    entrypoint: "@astrojs/cloudflare/entrypoints/server",
                    previewUrls: true,
                    observability: {
                        enabled: true,
                    },
                    assets: {
                        htmlHandling: "drop-trailing-slash",
                    },
                    domains: ["sta.bentobot.xyz"],
                    env: {
                        DB: bindings.d1({
                            name: "bento-web-db-staging",
                            id: "12a557e1-74bc-4429-b5d3-25a25b0df70a",
                        }),
                        ASSETS: bindings.assets(),
                    },
                },
            };
        }
        case "prod": {
            return {
                worker: {
                    name: "bento-web",
                    compatibilityDate: "2025-06-14",
                    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
                    entrypoint: "@astrojs/cloudflare/entrypoints/server",
                    previewUrls: true,
                    observability: {
                        enabled: true,
                    },
                    assets: {
                        htmlHandling: "drop-trailing-slash",
                    },
                    env: {
                        DB: bindings.d1({
                            name: "bento-web-db",
                            id: "ea4bb36c-7a3d-41a4-8d46-e2bb7ede1a06",
                        }),
                        ASSETS: bindings.assets(),
                    },
                },
            };
        }
        default: {
            // Preserve the previous top-level Wrangler configuration when no mode is selected.
            return {
                worker: {
                    name: "bento-web-staging",
                    compatibilityDate: "2025-06-14",
                    compatibilityFlags: ["nodejs_compat", "global_fetch_strictly_public"],
                    entrypoint: "@astrojs/cloudflare/entrypoints/server",
                    previewUrls: true,
                    observability: {
                        enabled: true,
                    },
                    assets: {
                        htmlHandling: "drop-trailing-slash",
                    },
                    env: {
                        DB: bindings.d1({
                            name: "bento-web-db",
                            id: "ea4bb36c-7a3d-41a4-8d46-e2bb7ede1a06",
                        }),
                        ASSETS: bindings.assets(),
                    },
                },
            };
        }
    }
});
