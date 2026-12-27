import {useState} from 'react';
import {
  Baby,
  BriefcaseBusiness,
  ChartColumn,
  FileText,
  HeartPulse,
  PackageCheck,
  Plane,
  Sparkles,
  Tag,
  Warehouse,
  Wrench,
} from 'lucide-react';
import {
  SideNav,
  SideNavItem,
  SideNavSection,
} from '@astryxdesign/core/SideNav';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';

const CASES = [
  {label: 'Online sales pricing', page: 'pricing-cost-case-study', icon: Tag},
  {label: 'Warehouse stock', page: 'warehouse-case-study', icon: Warehouse},
  {label: 'Order fulfilment', page: 'fulfilment-case-study', icon: PackageCheck},
  {label: 'Late deliveries', page: 'usaid-case-study', icon: Plane},
  {label: 'Hospital readmissions', page: 'readmissions-case-study', icon: HeartPulse},
  {label: 'Childcare retention', page: 'childcare-retention-case-study', icon: Baby},
  {
    label: 'Recommendations',
    page: 'recommendation-systems-case-study',
    icon: Sparkles,
  },
];
const PAGES = [
  {label: 'CV', page: 'cv', icon: FileText},
  {label: 'Tools', page: 'tools', icon: Wrench},
  {label: 'Work with me', page: 'work-with-me', icon: BriefcaseBusiness},
];

export function ReportsNav() {
  const [query, setQuery] = useState('');
  const matches = list =>
    list.filter(l => l.label.toLowerCase().includes(query.trim().toLowerCase()));
  const links = list =>
    list.map(({label, page, icon}) => (
      <SideNavItem key={page} label={label} icon={icon} href={`/${page}`} />
    ));
  const cases = matches(CASES);
  const pages = matches(PAGES);

  return (
    <SideNav
      topContent={
        <TextInput
          label="Search pages"
          isLabelHidden
          placeholder="Search"
          startIcon="search"
          value={query}
          onChange={setQuery}
          hasClear
          width="100%"
        />
      }>
      <SideNavSection title="Overview">
        <SideNavItem label="Sales report" icon={ChartColumn} isSelected />
      </SideNavSection>
      {cases.length > 0 && (
        <SideNavSection title="Case studies">{links(cases)}</SideNavSection>
      )}
      {pages.length > 0 && (
        <SideNavSection title="More">{links(pages)}</SideNavSection>
      )}
      {cases.length + pages.length === 0 && (
        <Text color="secondary" role="status">
          No pages match
        </Text>
      )}
    </SideNav>
  );
}
