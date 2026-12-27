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
} from 'lucide-react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Card} from '@astryxdesign/core/Card';
import {HStack} from '@astryxdesign/core/HStack';
import {
  SideNav,
  SideNavHeading,
  SideNavItem,
  SideNavSection,
} from '@astryxdesign/core/SideNav';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {VStack} from '@astryxdesign/core/VStack';
import face from '../../assets/face.jpg';

const SITE = 'https://chigozie-nkwopara.netlify.app';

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
  {label: 'Work with me', page: 'work-with-me', icon: BriefcaseBusiness},
];

export function ReportsNav() {
  const [query, setQuery] = useState('');
  const matches = list =>
    list.filter(l => l.label.toLowerCase().includes(query.trim().toLowerCase()));
  const links = list =>
    list.map(({label, page, icon}) => (
      <SideNavItem key={page} label={label} icon={icon} href={`${SITE}/${page}`} />
    ));
  const cases = matches(CASES);
  const pages = matches(PAGES);

  return (
    <SideNav
      header={<SideNavHeading heading="Portfolio" headingHref={SITE} />}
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
      }
      footer={
        <Card variant="muted" padding={2}>
          <HStack gap={2} vAlign="center">
            <Avatar src={face} name="Chigozie Nkwopara" size="md" />
            <VStack gap={0}>
              <Text weight="bold">Chigozie Nkwopara</Text>
              <Text type="supporting" color="secondary">
                Commercial Analyst
              </Text>
            </VStack>
          </HStack>
        </Card>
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
