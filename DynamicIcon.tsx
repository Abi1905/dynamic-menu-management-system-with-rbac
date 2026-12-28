import React from 'react';
import * as LucideIcons from 'lucide-react';
import { LucideProps } from 'lucide-react';

interface DynamicIconProps extends LucideProps {
  name: string;
}

export const DynamicIcon: React.FC<DynamicIconProps> = ({ name, ...props }) => {
  // Try exact match or fallback to Circle/Menu
  const IconComponent = (LucideIcons as Record<string, any>)[name] || LucideIcons.Circle;
  return <IconComponent {...props} />;
};
