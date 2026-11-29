import arcjet, { shield, detectBot, slidingWindow } from "@arcjet/node";

let aj;

export const getArcjet = () => {
  if (aj) return aj;

  const key = process.env.ARCJET_KEY?.trim();
  if (!key) {
    throw new Error("ARCJET_KEY is required to enable request protection");
  }

  aj = arcjet({
    key,
    rules: [
      shield({ mode: "LIVE" }),
      detectBot({
        mode: "LIVE",
        allow: ["CATEGORY:SEARCH_ENGINE", "CATEGORY:PREVIEW"],
      }),
      slidingWindow({
        mode: "LIVE",
        interval: 60,
        max: 100,
      }),
    ],
  });

  return aj;
};
