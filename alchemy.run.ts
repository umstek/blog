import * as Alchemy from "alchemy";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Effect from "effect/Effect";

const ACCOUNT_ID = "84852d6800f7db35978215369b76b2b7";

export default Alchemy.Stack(
  "blog",
  {
    providers: Cloudflare.providers(),
    state: Cloudflare.state({ accountId: ACCOUNT_ID }),
  },
  Effect.gen(function* () {
    const stage = yield* Alchemy.Stage;
    if (stage !== "staging" && stage !== "production") {
      throw new Error(`Unsupported stage "${stage}" (expected "staging" or "production").`);
    }

    const isProd = stage === "production";
    const site = yield* Cloudflare.Worker("BlogSite", {
      name: isProd ? "blog" : "blog-staging",
      domain: isProd ? "blog.umstek.com" : "blog.staging.umstek.com",
      workersDev: false,
      compatibility: {
        date: "2026-12-01",
      },
      assets: {
        directory: "./dist",
        htmlHandling: "auto-trailing-slash",
      },
    });

    return {
      url: site.url,
    };
  }),
);
