const apiOrigin = URL.parse(process.env.RICE_API_ORIGIN ?? "");
if (
  !apiOrigin ||
  apiOrigin.protocol !== "https:" ||
  apiOrigin.username ||
  apiOrigin.password ||
  apiOrigin.pathname !== "/" ||
  apiOrigin.search ||
  apiOrigin.hash
) {
  throw new Error("Set RICE_API_ORIGIN to the HTTPS origin of the Render API.");
}

export const config = {
  framework: "vite",
  buildCommand: "npm run build",
  outputDirectory: "dist",
  rewrites: [
    { source: "/api/:path*", destination: apiOrigin.origin + "/api/:path*" },
  ],
};
