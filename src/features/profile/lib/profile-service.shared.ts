import { Schema } from "effect";

import { NonEmpty } from "@/lib/validation-schemas";

export const ProfileSchema = Schema.Struct({
	name: NonEmpty("Name"),
	age: Schema.NullOr(Schema.Number),
	motivation: Schema.NullOr(Schema.String),
});

export const UpdateProfileInput = Schema.partial(ProfileSchema);
export type UpdateProfileInput = typeof UpdateProfileInput.Type;
