import type { ReactNode } from "react";

export type SidebarNavItem = {
	title: string;
	path?: string;
	icon?: ReactNode;
	subItems?: SidebarNavItem[];
};

export type SidebarNavGroup = {
	label?: string;
	items: SidebarNavItem[];
};

export const navGroups: SidebarNavGroup[] = [
	{
		label: "Product",
		items: [
			{
				title: "Dashboard",
				path: "#/dashboard",
				icon: (
					<IconPlaceholder
						hugeicons="DashboardSquare01Icon"
						lucide="LayoutGridIcon"
						phosphor="SquaresFourIcon"
						remixicon="RiDashboardLine"
						tabler="IconLayoutGrid"
					/>
				),
			},
			{
				title: "Analytics",
				path: "#/analytics",
				icon: (
					<IconPlaceholder
						hugeicons="Analytics02Icon"
						lucide="BarChart3Icon"
						phosphor="ChartBarIcon"
						remixicon="RiBarChartLine"
						tabler="IconChartBar"
					/>
				),
			},
			{
				title: "Projects",
				path: "#/projects",
				icon: (
					<IconPlaceholder
						hugeicons="Briefcase02Icon"
						lucide="BriefcaseIcon"
						phosphor="BriefcaseIcon"
						remixicon="RiBriefcaseLine"
						tabler="IconBriefcase"
					/>
				),
			},
		],
	},
	{
		label: "Workspace",
		items: [
			{
				title: "Team",
				path: "#/team",
				icon: (
					<IconPlaceholder
						hugeicons="UserMultipleIcon"
						lucide="UsersIcon"
						phosphor="UsersIcon"
						remixicon="RiGroupLine"
						tabler="IconUsers"
					/>
				),
			},
			{
				title: "Integrations",
				path: "#/integrations",
				icon: (
					<IconPlaceholder
						hugeicons="Plug01Icon"
						lucide="PlugIcon"
						phosphor="PlugIcon"
						remixicon="RiPlugLine"
						tabler="IconPlug"
					/>
				),
			},
			{
				title: "API Keys",
				path: "#/api-keys",
				icon: (
					<IconPlaceholder
						hugeicons="Key01Icon"
						lucide="KeyRoundIcon"
						phosphor="KeyIcon"
						remixicon="RiKey2Line"
						tabler="IconKey"
					/>
				),
			},
		],
	},
	{
		label: "Administration",
		items: [
			{
				title: "Settings",
				path: "#/settings",
				icon: (
					<IconPlaceholder
						hugeicons="Settings01Icon"
						lucide="SettingsIcon"
						phosphor="GearIcon"
						remixicon="RiSettings3Line"
						tabler="IconSettings"
					/>
				),
			},
			{
				title: "Billing",
				path: "#/billing",
				icon: (
					<IconPlaceholder
						hugeicons="CreditCardIcon"
						lucide="CreditCardIcon"
						phosphor="CreditCardIcon"
						remixicon="RiBankCardLine"
						tabler="IconCreditCard"
					/>
				),
			},
		],
	},
];

export const footerNavLinks: SidebarNavItem[] = [
	{
		title: "Help Center",
		path: "#/help",
		icon: (
			<IconPlaceholder
				hugeicons="HelpCircleIcon"
				lucide="HelpCircleIcon"
				phosphor="QuestionIcon"
				remixicon="RiQuestionLine"
				tabler="IconHelpCircle"
			/>
		),
	},
	{
		title: "Documentation",
		path: "#/documentation",
		icon: (
			<IconPlaceholder
				hugeicons="BookOpen01Icon"
				lucide="BookOpenIcon"
				phosphor="BookOpenIcon"
				remixicon="RiBookOpenLine"
				tabler="IconBook"
			/>
		),
	},
];

export const navLinks: SidebarNavItem[] = [
	...navGroups.flatMap((group) =>
		group.items.flatMap((item) =>
			item.subItems?.length ? [item, ...item.subItems] : [item]
		)
	),
	...footerNavLinks,
];
