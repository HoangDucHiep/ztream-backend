"use client";

import { AuthWrapper } from "../AuthWrapper";

export function CreateAccountForm() {
	return (
		<AuthWrapper
			heading="Registration in TeaStream"
			backButtonLabel="Do you have an account? Log in"
			backButtonHref="/account/login"
		>
			CreateAccountForm
		</AuthWrapper>
	);
}
