import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {HStack} from '@astryxdesign/core/HStack';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/VStack';

// Shows the theme's type, colors, surfaces and buttons in one place.
export function Sample({themeName}) {
  return (
    <Card padding={6}>
      <VStack gap={4}>
        <VStack gap={1}>
          <Heading level={1}>{themeName}</Heading>
          <Text color="secondary">Analytics that turn data into decisions.</Text>
        </VStack>
        <Text>
          This card shows the headings, body text, surface and buttons that your
          app gets from the theme.
        </Text>
        <HStack gap={2}>
          <Button label="View case study" variant="primary" />
          <Button label="Download CV" />
        </HStack>
      </VStack>
    </Card>
  );
}
