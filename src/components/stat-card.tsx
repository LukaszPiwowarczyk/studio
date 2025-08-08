import type { ReactNode } from 'react';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';

interface StatCardProps {
  icon: ReactNode;
  label: string;
  value: string | number;
  className?: string;
  children?: ReactNode;
}

export function StatCard({ icon, label, value, className, children }: StatCardProps) {
  return (
    <Card className={cn("flex flex-col", className)}>
      <div className="flex-grow">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-1">
          <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
          <div className="text-muted-foreground">{icon}</div>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="text-2xl font-bold">{value}</div>
        </CardContent>
      </div>
      {children && <CardFooter className="pt-2 pb-4">{children}</CardFooter>}
    </Card>
  );
}
