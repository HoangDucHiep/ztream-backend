import { sidebarStore } from "@/store/sidebar/sidebar.store";

export function useSidebar() {
	const isCollapsed = sidebarStore((state) => state.isCollapsed);
	const setIsCollapsed = sidebarStore((state) => state.setIsCollapsed);

	const open = () => {
		console.log("CLICKED OPEN");
		setIsCollapsed(false);
	};
	const close = () => {
		console.log("CLICKED CLOSE");
		setIsCollapsed(true);
	};

	return { isCollapsed, open, close };
}
