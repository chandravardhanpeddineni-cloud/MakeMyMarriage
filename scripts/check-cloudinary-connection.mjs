import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { loadEnvConfig } = require("@next/env");
loadEnvConfig(process.cwd());

const names = ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"];
const config = Object.fromEntries(names.map((name) => [name, process.env[name]?.trim()]));
const missing = names.filter((name) => !config[name]);

if (missing.length) {
  console.error(`Cloudinary connection not checked. Add these variables to .env.local: ${missing.join(", ")}`);
  process.exit(1);
}

try {
  const response = await fetch(`https://api.cloudinary.com/v1_1/${encodeURIComponent(config.CLOUDINARY_CLOUD_NAME)}/ping`, {
    headers: {
      Authorization: `Basic ${Buffer.from(`${config.CLOUDINARY_API_KEY}:${config.CLOUDINARY_API_SECRET}`).toString("base64")}`,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    console.error(`Cloudinary connection failed (HTTP ${response.status}). Check the cloud name and API credentials.`);
    process.exit(1);
  }

  const result = await response.json();
  if (result.status !== "ok") {
    console.error("Cloudinary responded, but did not confirm a healthy connection.");
    process.exit(1);
  }

  console.log(`Cloudinary connection successful for cloud "${config.CLOUDINARY_CLOUD_NAME}".`);
} catch {
  console.error("Cloudinary connection failed. Check network access and try again.");
  process.exit(1);
}
