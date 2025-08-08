
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/stat-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Timer, Layers, Users, Repeat, BarChart, Play, Pause, Trash2, Plus, Minus, Settings, PlusCircle, Trash, Sigma } from 'lucide-react';

interface BlindLevel {
  smallBlind: number;
  bigBlind: number;
}

interface GameSettings {
  levelDuration: number;
  initialPlayers: number;
  initialStack: number;
  rebuyStack: number;
  addOnStack: number;
  blinds: BlindLevel[];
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

const defaultBlinds: BlindLevel[] = [
  { smallBlind: 100, bigBlind: 200 },
];

export default function PokerTimer() {
  const [settings, setSettings] = useState<GameSettings>({
    levelDuration: 15,
    initialPlayers: 9,
    initialStack: 10000,
    rebuyStack: 10000,
    addOnStack: 15000,
    blinds: defaultBlinds,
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
    addOns: 0,
    breakTime: 0,
  });

  const [blindIncrement, setBlindIncrement] = useState(500);

  const totalChips = useMemo(() => {
    return settings.initialStack * settings.initialPlayers + gameState.rebuys * settings.rebuyStack + gameState.addOns * settings.addOnStack;
  }, [settings.initialStack, settings.initialPlayers, gameState.rebuys, settings.rebuyStack, gameState.addOns, settings.addOnStack]);

  const averageStack = useMemo(() => {
    return gameState.players > 0 ? Math.floor(totalChips / gameState.players) : 0;
  }, [totalChips, gameState.players]);

  const currentBlinds = useMemo(() => {
    return settings.blinds[gameState.currentLevel - 1] || settings.blinds[settings.blinds.length - 1];
  }, [gameState.currentLevel, settings.blinds]);

  const nextBlinds = useMemo(() => {
    return settings.blinds[gameState.currentLevel] || null;
  }, [gameState.currentLevel, settings.blinds]);

  useEffect(() => {
    let gameTimer: NodeJS.Timeout;
    if (gameState.isStarted) {
        if (!gameState.isPaused) {
            gameTimer = setInterval(() => {
                setGameState(prev => {
                    if (prev.levelTime <= 1) {
                        const nextLevel = prev.currentLevel < settings.blinds.length ? prev.currentLevel + 1 : prev.currentLevel;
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
        } else {
             gameTimer = setInterval(() => {
                setGameState(prev => ({
                    ...prev,
                    breakTime: prev.breakTime + 1
                }));
             }, 1000);
        }
    }
    return () => clearInterval(gameTimer);
  }, [gameState.isStarted, gameState.isPaused, settings.blinds.length, settings.levelDuration]);

  const handleSettingsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const numericValue = value === '' ? '' : Number(value);
    setSettings(prev => ({ ...prev, [e.target.name]: numericValue }));
  };

  const handleBlindChange = (index: number, field: keyof BlindLevel, value: string) => {
    const numericValue = Number(value);
    const newBlinds = [...settings.blinds];
    newBlinds[index] = { ...newBlinds[index], [field]: isNaN(numericValue) ? 0 : numericValue };
    setSettings(prev => ({ ...prev, blinds: newBlinds }));
  };

  const addBlindLevel = () => {
    const lastLevel = settings.blinds[settings.blinds.length - 1] || { smallBlind: 0, bigBlind: 0 };
    const increment = Number(blindIncrement) || 0;
    const newSmallBlind = lastLevel.smallBlind + increment;
    const newLevel = { smallBlind: newSmallBlind, bigBlind: newSmallBlind * 2 };
    setSettings(prev => ({ ...prev, blinds: [...prev.blinds, newLevel]}));
  };

  const removeBlindLevel = (index: number) => {
    if (settings.blinds.length <= 1) return;
    const newBlinds = settings.blinds.filter((_, i) => i !== index);
    setSettings(prev => ({ ...prev, blinds: newBlinds }));
  };

  const handleStartGame = () => {
    const parsedSettings = {
        levelDuration: Number(settings.levelDuration) || 15,
        initialPlayers: Number(settings.initialPlayers) || 9,
        initialStack: Number(settings.initialStack) || 10000,
        rebuyStack: Number(settings.rebuyStack) || 10000,
        addOnStack: Number(settings.addOnStack) || 15000,
        blinds: settings.blinds.map(b => ({
          smallBlind: Number(b.smallBlind) || 0,
          bigBlind: Number(b.bigBlind) || 0,
        })).filter(b => b.smallBlind > 0 && b.bigBlind > 0),
    };

    if (parsedSettings.blinds.length === 0) {
        parsedSettings.blinds = defaultBlinds;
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
      addOns: 0,
      breakTime: 0,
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
      addOns: 0,
      breakTime: 0,
    });
  };

  const handlePlayerCount = (amount: number) => {
    setGameState(prev => ({ ...prev, players: Math.max(0, prev.players + amount) }));
  };
  
  const handleRebuy = () => {
    setGameState(prev => ({...prev, rebuys: prev.rebuys + 1}));
  }

  const handleAddOn = () => {
    setGameState(prev => ({...prev, addOns: prev.addOns + 1}));
  }

  const progressValue = (settings.levelDuration * 60 - gameState.levelTime) / (settings.levelDuration * 60) * 100;

  if (gameState.showSettings) {
    return (
      <Card className="w-full max-w-4xl mx-auto shadow-2xl shadow-primary/20 border-primary/50">
        <CardHeader>
          <CardTitle className="text-2xl font-bold text-center flex items-center justify-center gap-2">
            <Settings className="text-primary"/> Hold'em Timer Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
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
            <div className="space-y-2">
              <Label htmlFor="rebuyStack">Rebuy Stack</Label>
              <Input id="rebuyStack" name="rebuyStack" type="number" min="1" value={settings.rebuyStack} onChange={handleSettingsChange} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="addOnStack">Add-on Stack</Label>
              <Input id="addOnStack" name="addOnStack" type="number" min="1" value={settings.addOnStack} onChange={handleSettingsChange} />
            </div>
          </div>
          
          <div>
            <Label className="text-lg font-semibold">Blind Structure</Label>
            <div className="mt-2 border rounded-lg overflow-hidden">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-1/4">Level</TableHead>
                            <TableHead className="w-1/3">Small Blind</TableHead>
                            <TableHead className="w-1/3">Big Blind</TableHead>
                            <TableHead className="w-1/12"></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {settings.blinds.map((level, index) => (
                            <TableRow key={index}>
                                <TableCell className="font-medium">{index + 1}</TableCell>
                                <TableCell>
                                    <Input type="number" value={level.smallBlind} onChange={(e) => handleBlindChange(index, 'smallBlind', e.target.value)} className="h-8"/>
                                </TableCell>
                                <TableCell>
                                    <Input type="number" value={level.bigBlind} onChange={(e) => handleBlindChange(index, 'bigBlind', e.target.value)} className="h-8"/>
                                </TableCell>
                                <TableCell>
                                    <Button variant="ghost" size="icon" onClick={() => removeBlindLevel(index)} disabled={settings.blinds.length <= 1}>
                                        <Trash className="h-4 w-4" />
                                    </Button>
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </div>
            <div className="flex items-end gap-2 mt-2">
              <div className="space-y-1">
                <Label htmlFor="blindIncrement" className="text-xs">Small Blind Increment</Label>
                <Input id="blindIncrement" type="number" value={blindIncrement} onChange={(e) => setBlindIncrement(Number(e.target.value))} className="h-9"/>
              </div>
              <Button variant="outline" size="sm" onClick={addBlindLevel} className="h-9">
                  <PlusCircle className="mr-2 h-4 w-4" /> Add Level
              </Button>
            </div>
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
        <div className="md:col-span-1 grid grid-rows-2 gap-4">
            <StatCard 
                icon={<Timer size={24}/>} 
                label="Total Time" 
                value={formatTime(gameState.totalTime)} 
            />
            <Card>
                <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Blinds</CardTitle>
                </CardHeader>
                <CardContent>
                    <p className="text-2xl font-bold">{currentBlinds.smallBlind.toLocaleString()} / {currentBlinds.bigBlind.toLocaleString()}</p>
                    {nextBlinds && <p className="text-sm text-muted-foreground">Next: {nextBlinds.smallBlind.toLocaleString()} / {nextBlinds.bigBlind.toLocaleString()}</p>}
                </CardContent>
            </Card>
        </div>
        <div className="md:col-span-2 p-6 rounded-lg bg-card flex flex-col justify-center items-center space-y-3">
            {gameState.isPaused ? (
                <div className="text-center">
                    <p className="text-5xl font-bold text-yellow-400">Break</p>
                    <p className="text-6xl font-bold tracking-tighter text-yellow-300">{formatTime(gameState.breakTime)}</p>
                </div>
            ) : (
              <>
                <div className="w-full flex justify-between items-baseline">
                    <p className="text-sm font-medium text-muted-foreground">Current Level</p>
                    <p className="text-sm font-medium text-muted-foreground">{gameState.currentLevel}/{settings.blinds.length}</p>
                </div>
                <p className="text-7xl font-bold tracking-tighter text-accent">{formatTime(gameState.levelTime)}</p>
                <Progress value={progressValue} className="w-full h-4 [&>div]:bg-accent transition-all duration-1000 ease-linear"/>
              </>
            )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={<Users size={24}/>} label="Players" value={gameState.players}>
           <div className="flex w-full gap-2">
            <Button variant="outline" size="sm" onClick={() => handlePlayerCount(-1)} disabled={gameState.players <= 0}><span className="sr-only">Remove player</span><Minus/></Button>
            <Button variant="outline" size="sm" onClick={() => handlePlayerCount(1)}><span className="sr-only">Add player</span><Plus/></Button>
           </div>
        </StatCard>
        <StatCard icon={<Repeat size={24}/>} label="Rebuys" value={gameState.rebuys}>
            <Button variant="outline" className="w-full" size="sm" onClick={handleRebuy}>
                <Plus className="mr-2 h-4 w-4"/> Add Rebuy
            </Button>
        </StatCard>
        <StatCard icon={<PlusCircle size={24}/>} label="Add-ons" value={gameState.addOns}>
            <Button variant="outline" className="w-full" size="sm" onClick={handleAddOn}>
                <Plus className="mr-2 h-4 w-4"/> Add Add-on
            </Button>
        </StatCard>
        <StatCard icon={<Sigma size={24}/>} label="Total Chips" value={totalChips.toLocaleString()} />
        <StatCard icon={<BarChart size={24}/>} label="Average Stack" value={averageStack.toLocaleString()} />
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

    