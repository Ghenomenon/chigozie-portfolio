import {FileText, Moon, Sun} from 'lucide-react';
import {Avatar} from '@astryxdesign/core/Avatar';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/HStack';
import {Icon} from '@astryxdesign/core/Icon';
import {IconButton} from '@astryxdesign/core/IconButton';
import {
  TopNav,
  TopNavHeading,
  TopNavItem,
  useTopNavRenderMode,
} from '@astryxdesign/core/TopNav';

// On a phone the CV link is in the menu, so the bar keeps only the theme switch.
function Actions({mode, onModeChange}) {
  const next = mode === 'dark' ? 'light' : 'dark';
  const isPhoneBar = useTopNavRenderMode() === 'mobile-bar';
  return (
    <HStack gap={2} vAlign="center">
      <IconButton
        label={`Switch to ${next} theme`}
        variant="ghost"
        icon={<Icon icon={mode === 'dark' ? Sun : Moon} />}
        onClick={() => onModeChange(next)}
      />
      {!isPhoneBar && (
        <Button label="View CV" href="/cv" icon={<Icon icon={FileText} />} />
      )}
    </HStack>
  );
}

// The same links, in the same order, as the header on the other pages.
export function SiteTopNav({mode, onModeChange}) {
  return (
    <TopNav
      label="Main"
      heading={
        <TopNavHeading
          logo={<Avatar src="/assets/face.jpg" name="" size={40} shape="rounded" />}
          logoLabel="Home"
          heading="Chigozie Nkwopara"
          subheading="Business & Commercial Analyst"
          headingHref="/"
        />
      }
      startContent={
        <>
          <TopNavItem label="Case studies" href="/#work" isSelected />
          <TopNavItem label="How I work" href="/#method" />
          <TopNavItem label="Background" href="/#background" />
          <TopNavItem label="Contact" href="/#contact" />
        </>
      }
      endContent={<Actions mode={mode} onModeChange={onModeChange} />}
    />
  );
}
