import PokerTimer from '@/components/poker-timer';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 sm:p-8 md:p-12 lg:p-24 bg-background">
      <div className="w-full max-w-5xl">
        <PokerTimer />
      </div>
    </main>
  );
}
