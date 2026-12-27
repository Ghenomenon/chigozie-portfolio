import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {Table, proportional} from '@astryxdesign/core/Table';
import {dollars, percent} from './report-format.js';
import {heatRows} from './reports-data.js';

const number = (key, header, value, format = dollars, minWidth = 70) => ({
  key,
  header,
  align: 'end',
  width: proportional(minWidth / 70, {minWidth}),
  renderCell: row => format(value(row)),
});

const columns = [
  {key: 'name', header: 'Category', width: proportional(2, {minWidth: 140})},
  ...heatRows[0].cells.map((c, i) =>
    number(c.month, c.short, row => row.cells[i].revenue),
  ),
  number('revenue', 'Revenue', row => row.revenue, dollars, 96),
  number('contribution', 'Contribution', row => row.contribution, dollars, 116),
  number('margin', 'Margin', row => row.margin, percent),
];

export function ReportTable({isOpen, onOpenChange}) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} width={1100}>
      <Layout
        height="auto"
        header={
          <DialogHeader
            title="Sales by category and month"
            subtitle="Revenue in US dollars. August covers 27 days."
            onOpenChange={onOpenChange}
          />
        }
        content={
          <LayoutContent>
            <Table data={heatRows} columns={columns} idKey="id" />
          </LayoutContent>
        }
      />
    </Dialog>
  );
}
