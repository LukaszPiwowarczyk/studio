"use client";

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/stat-card';
import { Timer, Layers, Users, Repeat, BarChart, Play, Pause, Trash2, Plus, Minus, Settings } from 'lucide-react';

interface GameSettings {
  totalLevels: number;
  levelDuration: number;
  initialPlayers: number;
  initialStack: number;
  rebuyStack: number;
}

const formatTime = (totalSeconds: number): string => {
  if (isNaN(totalSeconds) || totalSeconds < 0) return "00:00";
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = Math.floor(totalSeconds % 60);

  const paddedMinutes = String(minutes).padStart(2, '0');
  const paddedSeconds = String(seconds).padStart(2, '0');

  if (hours > 0) {
    const paddedHours = String(hours).padStart(2, '0');
    return `${paddedHours}:${paddedMinutes}:${paddedSeconds}`;
  }
  
  return `${paddedMinutes}:${paddedSeconds}`;
};

export default function PokerTimer() {
  const [settings, setSettings] = useState<GameSettings>({
    totalLevels: 20,
    levelDuration: 15,
    initialPlayers: 9,
    initialStack: 10000,
    rebuyStack: 10000,
  });

  const [gameState, setGameState] = useState({
    isStarted: false,
    isPaused: false,
    showSettings: true,
    totalTime: 0,
    currentLevel: 1,
    levelTime: settings.levelDuration * 60,
    players: settings.initialPlayers,
    rebuys: 0,
  });

  const totalChips = useMemo(() => {
    return settings.initialStack * settings.initialPlayers + gameState.rebuys * settings.rebuyStack;
  }, [settings.initialStack, settings.initialPlayers, gameState.rebuys, settings.rebuyStack]);

  const averageStack = useMemo(() => {
    return gameState.players > 0 ? Math.floor(totalChips / gameState.players) : 0;
  }, [totalChips, gameState.players]);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (gameState.isStarted && !gameState.isPaused) {
      timer = setInterval(() => {
        setGameState(prev => {
          if (prev.levelTime <= 1) {
            const nextLevel = prev.currentLevel < settings.totalLevels ? prev.currentLevel + 1 : prev.currentLevel;
            return {
              ...prev,
              totalTime: prev.totalTime + 1,
              currentLevel: nextLevel,
              levelTime: settings.levelDuration * 60,
            };
          }
          return {
            ...prev,
            totalTime: prev.totalTime + 1,
            levelTime: prev.levelTime - 1,
          };
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [gameState.isStarted, gameState.isPaused, settings.totalLevels, settings.levelDuration]);

  const handleSettingsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow empty input for better user experience, but treat as 0 for calculations
    const numericValue = value === '' ? '' : Number(value);
    setSettings(prev => ({ ...prev, [e.target.name]: numericValue }));
  };

  const handleStartGame = () => {
    const parsedSettings = {
        totalLevels: Number(settings.totalLevels) || 20,
        levelDuration: Number(settings.levelDuration) || 15,
        initialPlayers: Number(settings.initialPlayers) || 9,
        initialStack: Number(settings.initialStack) || 10000,
        rebuyStack: Number(settings.rebuyStack) || 10000,
    }
    setSettings(parsedSettings);
    setGameState(prev => ({
      ...prev,
      isStarted: true,
      showSettings: false,
      isPaused: false,
      totalTime: 0,
      currentLevel: 1,
      levelTime: parsedSettings.levelDuration * 60,
      players: parsedSettings.initialPlayers,
      rebuys: 0,
    }));
  };

  const togglePause = () => {
    setGameState(prev => ({ ...prev, isPaused: !prev.isPaused }));
  };

  const handleReset = () => {
    setGameState({
      isStarted: false,
      isPaused: false,
      showSettings: true,
      totalTime: 0,
      currentLevel: 1,
      levelTime: settings.levelDuration * 60,
      players: settings.initialPlayers,
      rebuys: 0,
    });
  };

  const handlePlayerCount = (amount: number) => {
    setGameState(prev => ({ ...prev, players: Math.max(0, prev.players + amount) }));
  };
  
  const handleRebuy = () => {
    setGameState(prev => ({...prev, rebuys: prev.rebuys + 1}));
  }

  const progressValue = (settings.levelDuration * 60 - gameState.levelTime) / (settings.levelDuration * 60) * 100;

  if (gameState.showSettings) {
    return (
      <Card className="w-full max-w-md mx-auto shadow-2xl shadow-primary/20 border-primary/50">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
            <Settings className="text-primary"/> Hold'em Timer Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="totalLevels">Total Levels</Label>
              <Input id="totalLevels" name="totalLevels" type="number" min="1" value={settings.totalLevels} onChange={handleSettingsChange} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="levelDuration">Level Duration (min)</Label>
              <Input id="levelDuration" name="levelDuration" type="number" min="1" value={settings.levelDuration} onChange={handleSettingsChange} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="initialPlayers">Players</Label>
              <Input id="initialPlayers" name="initialPlayers" type="number" min="2" value={settings.initialPlayers} onChange={handleSettingsChange} />
            </div>
             <div className="space-y-2">
              <Label htmlFor="initialStack">Starting Stack</Label>
              <Input id="initialStack" name="initialStack" type="number" min="1" value={settings.initialStack} onChange={handleSettingsChange} />
            </div>
          </div>
           <div className="space-y-2">
              <Label htmlFor="rebuyStack">Rebuy/Add-on Stack</Label>
              <Input id="rebuyStack" name="rebuyStack" type="number" min="1" value={settings.rebuyStack} onChange={handleSettingsChange} />
          </div>
          <Button onClick={handleStartGame} className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" size="lg">
            <Play className="mr-2"/> Start Game
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="text-center">
        <h1 className="text-5xl font-bold tracking-tighter" style={{color: 'hsl(var(--accent))'}}>Hold'em Timer</h1>
        <p className="text-muted-foreground">The game is on!</p>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard 
            icon={<Timer size={24}/>} 
            label="Total Time" 
            value={formatTime(gameState.totalTime)} 
            className="md:col-span-1"
        />
        <div className="md:col-span-2 p-6 rounded-lg bg-card flex flex-col justify-center items-center space-y-3">
            <div className="w-full flex justify-between items-baseline">
                <p className="text-sm font-medium text-muted-foreground">Current Level</p>
                <p className="text-sm font-medium text-muted-foreground">{gameState.currentLevel}/{settings.totalLevels}</p>
            </div>
            <p className="text-6xl font-bold tracking-tighter text-accent">{formatTime(gameState.levelTime)}</p>
            <Progress value={progressValue} className="w-full h-4 [&>div]:bg-accent transition-all duration-1000 ease-linear"/>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={<Users size={24}/>} label="Players" value={gameState.players}>
           <div className="flex w-full gap-2">
            <Button variant="outline" size="sm" onClick={() => handlePlayerCount(-1)} disabled={gameState.players <= 0}><span className="sr-only">Remove player</span><Minus/></Button>
            <Button variant="outline" size="sm" onClick={() => handlePlayerCount(1)}><span className="sr-only">Add player</span><Plus/></Button>
           </div>
        </StatCard>
        <StatCard icon={<Repeat size={24}/>} label="Rebuys / Add-ons" value={gameState.rebuys}>
            <Button variant="outline" className="w-full" size="sm" onClick={handleRebuy}>
                <Plus className="mr-2 h-4 w-4"/> Add Rebuy
            </Button>
        </StatCard>
        <StatCard icon={<BarChart size={24}/>} label="Average Stack" value={averageStack.toLocaleString()} className="col-span-2 lg:col-span-1" />
      </div>

      <div className="flex flex-wrap justify-center gap-4 pt-4">
        <Button onClick={togglePause} size="lg" className="min-w-[150px] bg-accent hover:bg-accent/90 text-accent-foreground">
          {gameState.isPaused ? <Play className="mr-2" /> : <Pause className="mr-2" />}
          {gameState.isPaused ? 'Resume' : 'Pause'}
        </Button>
        <Button onClick={handleReset} variant="outline" size="lg" className="min-w-[150px]">
          <Trash2 className="mr-2"/> End & Reset
        </Button>
      </div>
    </div>
  );
}
