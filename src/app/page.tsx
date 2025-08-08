import PokerTimer from '@/components/poker-timer';

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <div className="w-full max-w-4xl">
        <PokerTimer />
      </div>
    </main>
  );
}
