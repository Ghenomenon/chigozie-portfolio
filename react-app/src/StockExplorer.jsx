import {useMemo, useState} from 'react';
import {AppShell} from '@astryxdesign/core/AppShell';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {useMediaQuery} from '@astryxdesign/core/hooks';
import {HStack} from '@astryxdesign/core/HStack';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {Link} from '@astryxdesign/core/Link';
import {Selector} from '@astryxdesign/core/Selector';
import {
  Table,
  proportional,
  useTablePagination,
  useTableSortable,
  useTableSortableState,
} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {VStack} from '@astryxdesign/core/VStack';
import {ItemDrawer} from './ItemDrawer.jsx';
import {count, money, percent, seconds} from './format.js';
import {categories, filterItems, items, summarise, zones} from './stock.js';

const CASE_STUDY = 'https://chigozie-nkwopara.netlify.app/warehouse-case-study';
const ANY_CATEGORY = 'All categories';
const ANY_ZONE = 'All zones';
const PAGE_SIZE = 20;
const START = {query: '', category: ANY_CATEGORY, zone: ANY_ZONE, view: 'all'};

const VIEW_OPTIONS = [
  {value: 'all', label: 'All stock'},
  {value: 'review', label: 'Above target, no stockout'},
  {value: 'stockout', label: 'Had a stockout'},
];

function Metric({label, value}) {
  return (
    <Card>
      <VStack gap={1}>
        <Text color="secondary">{label}</Text>
        <Text type="display-3" hasTabularNumbers>
          {value}
        </Text>
      </VStack>
    </Card>
  );
}

function buildColumns(isNarrow, onOpen) {
  const number = (key, header, format, minWidth) => ({
    key,
    header,
    align: 'end',
    sortable: true,
    width: proportional(1, {minWidth}),
    renderCell: row => format(row[key]),
  });
  const columns = [
    {
      key: 'id',
      header: 'SKU',
      sortable: true,
      width: proportional(1, {minWidth: 96}),
      renderCell: row => <Link onClick={() => onOpen(row)}>{row.id}</Link>,
    },
    {key: 'category', header: 'Category', sortable: true},
    {key: 'zone', header: 'Zone', sortable: true},
    number('stockouts', 'Stockouts', count, 110),
    number('stock', 'Stock', count, 76),
    number('target', 'Target', count, 80),
    number('excess', isNarrow ? 'Excess' : 'Excess a day', money, 96),
  ];
  const hidden = ['category', 'zone', 'stockouts', 'target'];
  return isNarrow ? columns.filter(c => !hidden.includes(c.key)) : columns;
}

// Width contract: below 700px the table keeps SKU, stock and excess, and the
// drawer holds the rest. Metrics go from 4 to 2 across through Grid minWidth.
export function StockExplorer() {
  const isNarrow = useMediaQuery('(max-width: 700px)');
  const [filters, setFilters] = useState(START);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(items[0]);
  const [isOpen, setIsOpen] = useState(false);

  const setFilter = key => value => {
    setFilters(current => ({...current, [key]: value}));
    setPage(1);
  };
  const reset = () => {
    setFilters(START);
    setPage(1);
  };
  const isFiltered = Object.keys(START).some(k => filters[k] !== START[k]);

  const rows = useMemo(
    () =>
      filterItems({
        ...filters,
        category: filters.category === ANY_CATEGORY ? null : filters.category,
        zone: filters.zone === ANY_ZONE ? null : filters.zone,
      }),
    [filters],
  );
  const summary = summarise(rows);
  const show = (value, format) => (rows.length ? format(value) : 'None');

  const {sortedData, sortConfig} = useTableSortableState({
    data: rows,
    defaultSort: [{sortKey: 'excess', direction: 'descending'}],
  });
  const sort = useTableSortable({
    ...sortConfig,
    onSortChange: next => {
      sortConfig.onSortChange(next);
      setPage(1);
    },
  });
  const pagination = useTablePagination({
    page,
    onPageChange: setPage,
    totalItems: rows.length,
    pageSize: PAGE_SIZE,
    variant: isNarrow ? 'compact' : 'pages',
  });

  const columns = buildColumns(isNarrow, row => {
    setSelected(row);
    setIsOpen(true);
  });

  return (
    <AppShell height="auto" variant="wash">
      <Layout
        height="auto"
        contentWidth={1200}
        content={
          <LayoutContent padding={isNarrow ? 4 : 6}>
            <VStack gap={6}>
              <VStack gap={2}>
                <Link href={CASE_STUDY}>Back to the warehouse case study</Link>
                <Heading level={1}>Which stock would you check first?</Heading>
                <Text color="secondary">
                  Search and sort all {count(items.length)} SKUs from the case
                  study. Select a SKU to see its details. The data is synthetic.
                </Text>
              </VStack>

              <Grid columns={{minWidth: 150, max: 4}} gap={4}>
                <Metric label="SKUs in view" value={count(summary.count)} />
                <Metric
                  label="Had a stockout last month"
                  value={show(summary.stockoutShare, percent)}
                />
                <Metric
                  label="Holding cost above target"
                  value={show(summary.excessShare, percent)}
                />
                <Metric
                  label="Average pick time"
                  value={show(summary.pickSeconds, seconds)}
                />
              </Grid>

              <Card>
                <VStack gap={4}>
                  <Grid columns={{minWidth: 150, max: 4}} gap={3}>
                    <TextInput
                      label="Search by SKU"
                      placeholder="Try ITM13059"
                      startIcon="search"
                      value={filters.query}
                      onChange={setFilter('query')}
                      hasClear
                      width="100%"
                    />
                    <Selector
                      label="Show"
                      options={VIEW_OPTIONS}
                      value={filters.view}
                      onChange={setFilter('view')}
                      width="100%"
                    />
                    <Selector
                      label="Category"
                      options={[ANY_CATEGORY, ...categories]}
                      value={filters.category}
                      onChange={setFilter('category')}
                      width="100%"
                    />
                    <Selector
                      label="Warehouse zone"
                      options={[ANY_ZONE, ...zones]}
                      value={filters.zone}
                      onChange={setFilter('zone')}
                      width="100%"
                    />
                  </Grid>
                  <HStack gap={3} hAlign="between" vAlign="center" wrap="wrap">
                    <Text color="secondary" role="status">
                      {count(rows.length)} of {count(items.length)} SKUs
                    </Text>
                    <Button
                      label="Reset filters"
                      isDisabled={!isFiltered}
                      onClick={reset}
                    />
                  </HStack>
                  <Table
                    data={sortedData.slice(
                      (page - 1) * PAGE_SIZE,
                      page * PAGE_SIZE,
                    )}
                    columns={columns}
                    idKey="id"
                    density="compact"
                    hasHover
                    plugins={{sort, pagination}}
                    emptyState={
                      <EmptyState
                        title="No SKUs match"
                        description="Change the search or reset the filters."
                      />
                    }
                  />
                </VStack>
              </Card>

              <Text type="supporting" color="secondary">
                Excess is the daily cost of stock above target: extra units
                times the holding cost per unit per day. Target is the reorder point plus daily demand times the
                review period. This is a list to check, not a list to cut.
              </Text>
            </VStack>
          </LayoutContent>
        }
      />
      <ItemDrawer item={selected} isOpen={isOpen} onOpenChange={setIsOpen} />
    </AppShell>
  );
}
