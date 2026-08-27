import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	env: {
		NEST_PUBLIC_SERVER_URL:
			process.env.NEST_PUBLIC_SERVER_URL ??
			"http://localhost:4000/graphql",
	},
	reactStrictMode: true,
};

export default nextConfig;
