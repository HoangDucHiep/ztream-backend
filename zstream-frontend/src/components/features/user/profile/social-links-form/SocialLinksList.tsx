import { Separator } from "@/components/ui/common/Separator";
import {
	useFindSocialLinksQuery,
	useRemoveSocialLinkMutation,
	useReorderSocialLinksMutation,
} from "@/graphql/generated/output";
import {
	DragDropContext,
	Draggable,
	Droppable,
	DropResult,
} from "@hello-pangea/dnd";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { positive } from "zod";
import { SocialLinkItem } from "./SocialLinkItem";
import { toast } from "sonner";

export function SocialLinksList() {
	const t = useTranslations("dashboard.settings.profile.socialLinks");

	const { data, refetch } = useFindSocialLinksQuery();
	const items = data?.findSocialLinks ?? [];

	const [socialLinks, setSocialLinks] = useState(items);

	useEffect(() => {
		setSocialLinks(items);
	}, [items]);

	const [reorder, { loading: isLoadingReorder }] =
		useReorderSocialLinksMutation({
			onCompleted() {
				refetch();
				toast.success(t("successReorderMessage"));
			},
			onError() {
				toast.error(t("errorReorderMessage"));
			},
		});

	function onDragEnd(result: DropResult) {
		if (!result.destination) return;

		const items = Array.from(socialLinks);
		const [reorderedItem] = items.splice(result.source.index, 1);
		items.splice(result.destination.index, 0, reorderedItem);

		const bulkUpdateData = items.map((socialLink, index) => ({
			id: socialLink.id,
			position: index,
		}));

		setSocialLinks(items);

		reorder({ variables: { list: bulkUpdateData } });
	}

	return socialLinks.length ? (
		<>
			<Separator />

			<div className="mt-5 px-5">
				<DragDropContext onDragEnd={onDragEnd}>
					<Droppable droppableId="socialLinks">
						{(provided) => (
							<div
								{...provided.droppableProps}
								ref={provided.innerRef}
							>
								{socialLinks.map((socialLink, index) => (
									<Draggable
										key={index}
										draggableId={socialLink.id}
										index={index}
										isDragDisabled={isLoadingReorder}
									>
										{(provided) => (
											<SocialLinkItem
												key={index}
												socialLink={socialLink}
												provided={provided}
											/>
										)}
									</Draggable>
								))}

								{provided.placeholder}
							</div>
						)}
					</Droppable>
				</DragDropContext>
			</div>
		</>
	) : null;
}
