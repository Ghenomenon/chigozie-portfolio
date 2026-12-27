import {Card} from '@astryxdesign/core/Card';
import {Badge} from '@astryxdesign/core/Badge';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Icon} from '@astryxdesign/core/Icon';
import {StackItem} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';
import {Sparkline} from './charts/Sparkline.jsx';

const Swatch = ({color}) => (
  <svg width={10} height={10} aria-hidden="true">
    <rect width={10} height={10} rx={3} fill={color} />
  </svg>
);

export function Legend({items}) {
  return (
    <HStack gap={3} vAlign="center" wrap="wrap">
      {items.map(({label, color}) => (
        <HStack key={label} gap={1} vAlign="center">
          <Swatch color={color} />
          <Text type="supporting">{label}</Text>
        </HStack>
      ))}
    </HStack>
  );
}

export function Panel({title, subtitle, end, children}) {
  return (
    <Card height="100%">
      <VStack gap={3} height="100%">
        <HStack gap={2} hAlign="between" vAlign="start" wrap="wrap">
          <VStack gap={0.5}>
            <Heading level={2}>{title}</Heading>
            <Text type="supporting" color="secondary">
              {subtitle}
            </Text>
          </VStack>
          {end}
        </HStack>
        {children}
      </VStack>
    </Card>
  );
}

export function Well({label, value}) {
  return (
    <StackItem size="fill">
      <Card variant="muted" padding={2}>
        <VStack gap={0}>
          <Text type="supporting" color="secondary">
            {label}
          </Text>
          <Text weight="bold">{value}</Text>
        </VStack>
      </Card>
    </StackItem>
  );
}

export function Facts({items}) {
  return (
    <HStack gap={4} wrap="wrap">
      {items.map(([label, value]) => (
        <HStack key={label} gap={1.5} vAlign="center">
          <Text type="supporting" color="secondary">
            {label}
          </Text>
          <Text weight="bold">{value}</Text>
        </HStack>
      ))}
    </HStack>
  );
}

export function StatCard({icon, label, value, change, changeLabel, trend, color}) {
  const isFlat = Number.parseFloat(changeLabel) === 0;
  return (
    <Card height="100%">
      <VStack gap={2}>
        <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
          <HStack gap={2} vAlign="center">
            <Icon icon={icon} size="sm" style={{color}} />
            <Heading level={3}>{label}</Heading>
          </HStack>
          <Badge
            variant={isFlat ? 'neutral' : change < 0 ? 'error' : 'success'}
            label={isFlat ? 'No change' : changeLabel}
            icon={
              isFlat ? undefined : (
                <Icon icon={change < 0 ? 'arrowDown' : 'arrowUp'} size="xsm" />
              )
            }
          />
        </HStack>
        <HStack gap={3} vAlign="end">
          <Text type="display-3">{value}</Text>
          <StackItem size="fill">
            <Sparkline
              values={trend}
              color={color}
              label={`${label} by month, January to August`}
            />
          </StackItem>
        </HStack>
        <Text type="supporting" color="secondary">
          Change from January–March to April–June
        </Text>
      </VStack>
    </Card>
  );
}
