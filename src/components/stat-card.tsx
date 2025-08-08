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
    <Card className={cn("flex flex-col justify-between shadow-lg", className)}>
      <div>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
          <div className="text-muted-foreground">{icon}</div>
        </CardHeader>
        <CardContent>
          <div className="text-4xl font-bold">{value}</div>
        </CardContent>
      </div>
      {children && <CardFooter className="pt-4">{children}</CardFooter>}
    </Card>
  );
}
