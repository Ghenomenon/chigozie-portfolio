import {Drawer, DrawerHeader} from '@astryxdesign/core/Drawer';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {count, money, pence, seconds} from './format.js';

function describe({stock, target, stockouts}) {
  const gap = Math.round(stock - target);
  const level =
    gap > 0
      ? `Stock is ${count(gap)} units above target`
      : gap < 0
        ? `Stock is ${count(-gap)} units below target`
        : 'Stock is on target';
  if (stockouts === 0) return `${level}, with no stockout last month.`;
  const times = stockouts === 1 ? 'once' : `${count(stockouts)} times`;
  const link = gap > 0 ? 'but it still' : 'and it';
  return `${level}, ${link} ran out ${times} last month.`;
}

export function ItemDrawer({item, isOpen, onOpenChange}) {
  const max = Math.max(item.stock, item.target);
  return (
    <Drawer
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      label={`Details for ${item.id}`}
      width={400}>
      <Layout
        header={<DrawerHeader title={item.id} onOpenChange={onOpenChange} />}
        content={
          <LayoutContent>
            <VStack gap={6}>
              <Text>{describe(item)}</Text>
              <VStack gap={3}>
                <ProgressBar
                  label="Stock"
                  value={item.stock}
                  max={max}
                  hasValueLabel
                  formatValueLabel={count}
                />
                <ProgressBar
                  label="Target"
                  value={item.target}
                  max={max}
                  variant="neutral"
                  hasValueLabel
                  formatValueLabel={count}
                />
              </VStack>
              <MetadataList>
                <MetadataListItem label="Category">{item.category}</MetadataListItem>
                <MetadataListItem label="Zone">{item.zone}</MetadataListItem>
                <MetadataListItem label="Stockouts last month">
                  {count(item.stockouts)}
                </MetadataListItem>
                <MetadataListItem label="Excess cost a day">
                  {money(item.excess)}
                </MetadataListItem>
                <MetadataListItem label="Holding cost per unit a day">
                  {pence(item.holdCost)}
                </MetadataListItem>
                <MetadataListItem label="Pick time">
                  {seconds(item.pickSeconds)}
                </MetadataListItem>
                <MetadataListItem label="Popularity score">
                  {item.popularity.toFixed(2)}
                </MetadataListItem>
              </MetadataList>
            </VStack>
          </LayoutContent>
        }
      />
    </Drawer>
  );
}
