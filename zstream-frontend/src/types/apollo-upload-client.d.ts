declare module "apollo-upload-client/public/createUploadLink.js" {
	import { ApolloLink } from "@apollo/client";

	interface CreateUploadLinkOptions {
		uri?: string;
		credentials?: RequestCredentials;
		headers?: Record<string, string>;
	}

	const createUploadLink: (options?: CreateUploadLinkOptions) => ApolloLink;

	export default createUploadLink;
}
