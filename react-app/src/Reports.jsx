import {useState} from 'react';
import {Moon, Package, Percent, ShoppingCart, Sun, Table2, Wallet} from 'lucide-react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Grid, GridSpan} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {HStack} from '@astryxdesign/core/HStack';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {Selector} from '@astryxdesign/core/Selector';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Gauge} from './charts/Gauge.jsx';
import {Heatmap} from './charts/Heatmap.jsx';
import {Radar} from './charts/Radar.jsx';
import {Treemap} from './charts/Treemap.jsx';
import {TrendChart} from './charts/TrendChart.jsx';
import {Facts, Legend, Panel, StatCard, Well} from './ReportPanel.jsx';
import {ReportsNav} from './ReportsNav.jsx';
import {ReportTable} from './ReportTable.jsx';
import {compactDollars, dollars, percent, whole} from './report-format.js';
import {
  categoryNames,
  comparison,
  dataColor,
  heatRows,
  monthly,
  quarterChange,
  summarise,
} from './reports-data.js';

const ALL = 'All categories';
const CASE_STUDY = 'https://chigozie-nkwopara.netlify.app/pricing-cost-case-study';
const HEAT = [
  {from: 0, color: 'light-dark(#cddcdf, #303c45)', label: 'Under $250'},
  {from: 250, color: 'light-dark(#8cc4c5, #28636c)', label: '$250+'},
  {from: 1000, color: 'light-dark(#4a9cc4, #3a86b4)', label: '$1,000+'},
  {from: 2500, color: 'light-dark(#2b62c8, #6ea6f7)', label: '$2,500+'},
  {from: 4000, color: 'light-dark(#55309e, #c3b0fa)', label: '$4,000+'},
];
const SHARES = [
  {key: 'revenueShare', label: 'Revenue', color: dataColor('purple')},
  {
    key: 'contributionShare',
    label: 'Contribution',
    color: dataColor('orange'),
    isDashed: true,
  },
];
const LARGEST_SHARE =
  Math.ceil(
    20 * Math.max(...comparison.flatMap(c => [c.revenueShare, c.contributionShare])),
  ) / 20;

const signed = value => percent(Math.abs(value));

// Width contract: 12 columns from 1100px. Below that, panels take the full
// width and small ones pair up. Below 700px everything is one column, and
// AppShell moves the side navigation into a menu.
export function Reports({mode, onModeChange}) {
  const isWide = useMediaQuery('(min-width: 1180px)');
  const isPhone = useMediaQuery('(max-width: 700px)');
  const [category, setCategory] = useState();
  const [isTableOpen, setIsTableOpen] = useState(false);
  const span = (wide, medium) => (isWide ? wide : isPhone ? 12 : medium);

  const total = summarise(category);
  const months = monthly(category);
  const change = quarterChange(category);
  const costs = total.revenue - total.contribution;
  const best = months.reduce((a, b) => (b.revenue > a.revenue ? b : a));
  const weakest = months.reduce((a, b) => (b.revenue < a.revenue ? b : a));
  const focus = comparison.find(c => c.id === (category ?? comparison[0].id));
  const isDark = mode === 'dark';

  return (
    <AppShell height="auto" variant="wash" sideNav={<ReportsNav />} contentPadding={isPhone ? 4 : 5}>
      <VStack gap={5}>
        <HStack gap={4} hAlign="between" vAlign="center" wrap="wrap">
          <VStack gap={0.5}>
            <Heading level={1}>Sales report</Heading>
            <Text color="secondary">
              Where an online shop earns its money, January to August 2024
            </Text>
          </VStack>
          <HStack gap={3} vAlign="center" wrap="wrap">
            <Selector
              label="Category"
              isLabelHidden
              options={[ALL, ...categoryNames]}
              value={category ?? ALL}
              onChange={value => setCategory(value === ALL ? undefined : value)}
              width={180}
            />
            <IconButton
              label={isDark ? 'Use light mode' : 'Use dark mode'}
              tooltip={isDark ? 'Use light mode' : 'Use dark mode'}
              icon={<Icon icon={isDark ? Sun : Moon} />}
              onClick={() => onModeChange(isDark ? 'light' : 'dark')}
            />
            <IconButton
              label="Show the figures as a table"
              tooltip="Show the figures as a table"
              icon={<Icon icon={Table2} />}
              onClick={() => setIsTableOpen(true)}
            />
            <Button label="Read the case study" variant="primary" href={CASE_STUDY} />
          </HStack>
        </HStack>

        <Grid columns={12} gap={5}>
          <GridSpan columns={span(6, 12)}>
            <Panel
              title="Revenue and contribution"
              subtitle="Band: product costs 10 points up or down"
              end={
                <Legend
                  items={[
                    {label: 'Revenue', color: dataColor('blue')},
                    {label: 'Contribution', color: dataColor('pink')},
                  ]}
                />
              }>
              <TrendChart data={months} money={dollars} compact={compactDollars} />
            </Panel>
          </GridSpan>

          <GridSpan columns={span(3, 6)}>
            <Panel title="Cost of sales" subtitle="Product, payment fees and shipping">
              <Gauge
                share={costs / total.revenue}
                value={percent(costs / total.revenue)}
                detail="of revenue"
              />
              <HStack gap={2}>
                <Well label="Costs" value={dollars(costs)} />
                <Well label="Left over" value={dollars(total.contribution)} />
              </HStack>
            </Panel>
          </GridSpan>

          <GridSpan columns={span(3, 6)}>
            <Panel
              title="Category scorecard"
              subtitle="Share of the whole shop">
              <Radar
                data={comparison}
                series={SHARES}
                max={LARGEST_SHARE}
                format={percent}
                selected={category}
                label={`${focus.name} brings in ${percent(focus.revenueShare)} of revenue and ${percent(focus.contributionShare)} of contribution.`}
              />
              <Legend items={SHARES} />
            </Panel>
          </GridSpan>

          <GridSpan columns={span(7, 12)}>
            <Panel
              title="Eight months of sales"
              subtitle="Revenue by category and month"
              end={<Legend items={HEAT} />}>
              <Heatmap
                rows={heatRows}
                steps={HEAT}
                format={dollars}
                selected={category}
                label="Revenue by category and month. The table view lists every figure."
              />
              <Facts
                items={[
                  ['Best month', `${best.short} · ${dollars(best.revenue)}`],
                  ['Weakest', `${weakest.short} · ${dollars(weakest.revenue)}`],
                  ['Average month', dollars(total.revenue / months.length)],
                ]}
              />
            </Panel>
          </GridSpan>

          <GridSpan columns={span(5, 12)}>
            <Panel
              title="What revenue is made of"
              subtitle="Select a category to filter the report"
              end={<Badge label={dollars(summarise().revenue)} />}>
              <Treemap
                data={comparison}
                format={dollars}
                percent={percent}
                selected={category}
                onSelect={setCategory}
              />
              <Text type="supporting" color="secondary">
                {focus.name} brings in {percent(focus.revenueShare)} of revenue
                and {percent(focus.contributionShare)} of contribution.
              </Text>
            </Panel>
          </GridSpan>

          <GridSpan columns={span(3, 6)}>
            <StatCard
              icon={Wallet}
              label="Revenue"
              value={dollars(total.revenue)}
              change={change.revenue}
              changeLabel={signed(change.revenue)}
              trend={months.map(m => m.revenue)}
              color={dataColor('blue')}
            />
          </GridSpan>
          <GridSpan columns={span(3, 6)}>
            <StatCard
              icon={Percent}
              label="Margin"
              value={percent(total.margin)}
              change={change.marginPoints}
              changeLabel={`${Math.abs(change.marginPoints).toFixed(1)} pt`}
              trend={months.map(m => m.margin)}
              color={dataColor('green')}
            />
          </GridSpan>
          <GridSpan columns={span(3, 6)}>
            <StatCard
              icon={ShoppingCart}
              label="Average order"
              value={dollars(total.averageOrder)}
              change={change.averageOrder}
              changeLabel={signed(change.averageOrder)}
              trend={months.map(m => m.averageOrder)}
              color={dataColor('pink')}
            />
          </GridSpan>
          <GridSpan columns={span(3, 6)}>
            <StatCard
              icon={Package}
              label="Units sold"
              value={whole(total.units)}
              change={change.units}
              changeLabel={signed(change.units)}
              trend={months.map(m => m.units)}
              color={dataColor('purple')}
            />
          </GridSpan>
        </Grid>

        <Text type="supporting" color="secondary">
          Public sample data: 240 orders, 1 January to 27 August 2024. Contribution
          is revenue less product cost, payment fees and shipping. The cost rates
          are assumptions from the case study.
        </Text>
      </VStack>
      <ReportTable isOpen={isTableOpen} onOpenChange={setIsTableOpen} />
    </AppShell>
  );
}
