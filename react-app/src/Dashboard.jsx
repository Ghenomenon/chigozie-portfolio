import {useState} from 'react';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Selector} from '@astryxdesign/core/Selector';
import {Table, proportional} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {
  categoryNames,
  compareCategories,
  revenueByMonth,
  source,
  summarise,
} from './sales.js';

const ALL = 'All categories';
const CASE_STUDY = 'https://chigozie-nkwopara.netlify.app/pricing-cost-case-study';

const money = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
const percent = new Intl.NumberFormat('en-GB', {
  style: 'percent',
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const comparison = compareCategories();
const largest = comparison[0];
const maxShare = Math.max(
  ...comparison.flatMap(c => [c.revenueShare, c.contributionShare]),
);

const columns = [
  {key: 'name', header: 'Category', width: proportional(1, {minWidth: 150})},
  {
    key: 'revenue',
    header: 'Revenue',
    width: proportional(1, {minWidth: 110}),
    align: 'end',
    renderCell: row => money.format(row.revenue),
  },
  {
    key: 'contribution',
    header: 'Contribution',
    width: proportional(1, {minWidth: 130}),
    align: 'end',
    renderCell: row => money.format(row.contribution),
  },
  {
    key: 'margin',
    header: 'Margin',
    width: proportional(1, {minWidth: 100}),
    align: 'end',
    renderCell: row => percent.format(row.margin),
  },
];

function Metric({label, value, detail}) {
  return (
    <Card>
      <VStack gap={1}>
        <Heading level={3}>
          {label}
        </Heading>
        <Text type="display-3" hasTabularNumbers>
          {value}
        </Text>
        <Text type="supporting" color="secondary">
          {detail}
        </Text>
      </VStack>
    </Card>
  );
}

function MonthlyRevenue({category}) {
  const months = revenueByMonth(category);
  const max = Math.max(...months.map(m => m.revenue));
  return (
    <Card>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>Revenue by month</Heading>
          <Text color="secondary">
            {category ?? ALL}, 2024. August data stops on the 27th.
          </Text>
        </VStack>
        {months.map(m => (
          <ProgressBar
            key={m.month}
            label={m.label}
            value={m.revenue}
            max={max}
            hasValueLabel
            formatValueLabel={value => money.format(value)}
          />
        ))}
      </VStack>
    </Card>
  );
}

function ShareComparison() {
  return (
    <Card>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={2}>Share of revenue and contribution</Heading>
          <Text color="secondary">
            {largest.name} brings in {percent.format(largest.revenueShare)} of
            revenue but {percent.format(largest.contributionShare)} of estimated
            contribution.
          </Text>
        </VStack>
        <Grid columns={{minWidth: 200, max: 2}} gap={4}>
          {comparison.map(c => (
            <VStack key={c.id} gap={2}>
              <Heading level={3}>{c.name}</Heading>
              <ProgressBar
                label="Revenue"
                value={c.revenueShare}
                max={maxShare}
                variant="neutral"
                hasValueLabel
                formatValueLabel={value => percent.format(value)}
              />
              <ProgressBar
                label="Contribution"
                value={c.contributionShare}
                max={maxShare}
                hasValueLabel
                formatValueLabel={value => percent.format(value)}
              />
            </VStack>
          ))}
        </Grid>
      </VStack>
    </Card>
  );
}

// Width contract: metrics go from 4 to 2 across and the two panels stack, both
// through Grid minWidth. The table scrolls inside its card on a phone.
export function Dashboard() {
  const [selected, setSelected] = useState(ALL);
  const category = selected === ALL ? undefined : selected;
  const summary = summarise(category);

  return (
    <Layout
      height="auto"
      contentWidth={1200}
      content={
        <LayoutContent role="main" padding={6}>
          <VStack gap={6}>
            <HStack gap={4} hAlign="between" vAlign="end" wrap="wrap">
              <VStack gap={1}>
                <Heading level={1}>Online sales dashboard</Heading>
                <Text color="secondary">
                  Public sample data, 1 January to 27 August 2024
                </Text>
              </VStack>
              <Selector
                label="Category"
                options={[ALL, ...categoryNames]}
                value={selected}
                onChange={setSelected}
                description="Changes the four totals and the monthly chart"
                width={280}
              />
            </HStack>

            <Grid columns={{minWidth: 150, max: 4}} gap={4}>
              <Metric
                label="Revenue"
                value={money.format(summary.revenue)}
                detail={`${summary.units} units sold`}
              />
              <Metric
                label="Orders"
                value={summary.orders}
                detail="January to August"
              />
              <Metric
                label="Average order"
                value={money.format(summary.averageOrder)}
                detail="Revenue divided by orders"
              />
              <Metric
                label="Estimated contribution"
                value={money.format(summary.contribution)}
                detail={`${percent.format(summary.margin)} of revenue`}
              />
            </Grid>

            <Grid columns={{minWidth: 320, max: 2}} gap={4}>
              <MonthlyRevenue category={category} />
              <ShareComparison />
            </Grid>

            <Card>
              <VStack gap={4}>
                <Heading level={2}>All categories compared</Heading>
                <Table data={comparison} columns={columns} idKey="id" />
              </VStack>
            </Card>

            <VStack gap={1}>
              <Text type="supporting" color="secondary">
                Contribution is revenue less product cost, payment fees and
                shipping. The cost rates are assumptions, not recorded costs.{' '}
                <Link type="supporting" href={CASE_STUDY} isExternalLink>
                  Read the method
                </Link>
              </Text>
              <Text type="supporting" color="secondary">
                Source: {source}
              </Text>
            </VStack>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
