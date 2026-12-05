import React from 'react';
import * as Icons from 'lucide-react';

interface ToolIconProps {
  name: string;
  className?: string;
  size?: number;
}

export const ToolIcon: React.FC<ToolIconProps> = ({ name, className = 'w-5 h-5', size = 20 }) => {
  // Try exact match or fallback
  const IconComponent = (Icons as Record<string, any>)[name] || Icons.Wrench;
  return <IconComponent className={className} size={size} />;
};
