
"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatCard } from '@/components/stat-card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Timer, Layers, Users, Repeat, BarChart, Play, Pause, Trash2, Plus, Minus, Settings, PlusCircle, Trash, Sigma, Clock, Hourglass } from 'lucide-react';

interface BlindLevel {
  smallBlind: number;
  bigBlind: number;
  ante: number;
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
  { smallBlind: 500, bigBlind: 1000, ante: 1000 },
];

const AceOfSpadesIcon = (props: React.SVGProps<SVGSVGElement>) => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      {...props}
    >
      <path d="M12.38,2.25A2.25,2.25,0,0,0,10.23,4.4L5.3,12.35a2,2,0,0,0,0,2.3l.1.18a2,2,0,0,0,3.29.13L12,9.45l3.28,5.51a2,2,0,0,0,3.29-.13l.1-.18a2,2,0,0,0,0-2.3L13.77,4.4A2.25,2.25,0,0,0,12.38,2.25Z" />
      <path d="M12,22a3.47,3.47,0,0,1-2.47-1H8.05a1,1,0,0,1,0-2H9.31a3.5,3.5,0,0,1,5.38,0h1.26a1,1,0,1,1,0,2h-1.48A3.47,3.47,0,0,1,12,22Z" />
    </svg>
);


export default function PokerTimer() {
  const [settings, setSettings] = useState<GameSettings>({
    levelDuration: 20,
    initialPlayers: 7,
    initialStack: 200000,
    rebuyStack: 200000,
    addOnStack: 100000,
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

  const [lastLevelEta, setLastLevelEta] = useState<Date | null>(null);
  const [blindIncrement, setBlindIncrement] = useState(500);
  const audioContextRef = useRef<AudioContext | null>(null);
  const gameStartTimeRef = useRef<Date | null>(null);
  const pauseStartTimeRef = useRef<number | null>(null);
  const totalPausedTimeRef = useRef(0);

  const playLevelEndSound = () => {
    if (!audioContextRef.current) return;
    const oscillator = audioContextRef.current.createOscillator();
    const gainNode = audioContextRef.current.createGain();
    
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(880, audioContextRef.current.currentTime);
    gainNode.gain.setValueAtTime(0.5, audioContextRef.current.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, audioContextRef.current.currentTime + 1);

    oscillator.connect(gainNode);
    gainNode.connect(audioContextRef.current.destination);
    
    oscillator.start();
    oscillator.stop(audioContextRef.current.currentTime + 1);
  };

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
    if (gameState.isStarted && !gameState.isPaused) {
      gameTimer = setInterval(() => {
          setGameState(prev => {
              if (prev.levelTime <= 1) {
                  playLevelEndSound();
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
    } else if (gameState.isStarted && gameState.isPaused) {
       gameTimer = setInterval(() => {
          setGameState(prev => ({
              ...prev,
              breakTime: prev.breakTime + 1
          }));
       }, 1000);
    }
    return () => clearInterval(gameTimer);
  }, [gameState.isStarted, gameState.isPaused, settings.blinds.length, settings.levelDuration]);

  useEffect(() => {
    if (gameState.isStarted && lastLevelEta) {
      const interval = setInterval(() => {
        if (!gameState.isPaused) {
          const secondsToLastLevel = (settings.blinds.length - 1) * settings.levelDuration * 60;
          const eta = new Date(gameStartTimeRef.current!.getTime() + (secondsToLastLevel * 1000) + (totalPausedTimeRef.current * 1000));
          setLastLevelEta(eta);
        }
      }, 1000);
      return () => clearInterval(interval);
    }
  }, [gameState.isStarted, gameState.isPaused, lastLevelEta, settings.blinds.length, settings.levelDuration]);


  const handleSettingsChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    const numericValue = value === '' ? '' : Number(value);
    setSettings(prev => ({ ...prev, [e.target.name]: numericValue }));
  };

  const handleBlindChange = (index: number, field: keyof BlindLevel, value: string) => {
    const numericValue = Number(value);
    const newBlinds = [...settings.blinds];
    const updatedBlind = { ...newBlinds[index], [field]: isNaN(numericValue) ? 0 : numericValue };
    if (field === 'bigBlind' && updatedBlind.ante === newBlinds[index].bigBlind) {
        updatedBlind.ante = updatedBlind.bigBlind;
    }
    newBlinds[index] = updatedBlind;
    setSettings(prev => ({ ...prev, blinds: newBlinds }));
  };

  const addBlindLevel = () => {
    const lastLevel = settings.blinds[settings.blinds.length - 1] || { smallBlind: 0, bigBlind: 0, ante: 0 };
    const increment = Number(blindIncrement) || 0;
    const newSmallBlind = lastLevel.smallBlind + increment;
    const newBigBlind = newSmallBlind * 2;
    const newLevel = { smallBlind: newSmallBlind, bigBlind: newBigBlind, ante: newBigBlind };
    setSettings(prev => ({ ...prev, blinds: [...prev.blinds, newLevel]}));
  };

  const removeBlindLevel = (index: number) => {
    if (settings.blinds.length <= 1) return;
    const newBlinds = settings.blinds.filter((_, i) => i !== index);
    setSettings(prev => ({ ...prev, blinds: newBlinds }));
  };

  const handleStartGame = () => {
    if (typeof window !== 'undefined' && !audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    const parsedSettings = {
        levelDuration: Number(settings.levelDuration) || 15,
        initialPlayers: Number(settings.initialPlayers) || 9,
        initialStack: Number(settings.initialStack) || 10000,
        rebuyStack: Number(settings.rebuyStack) || 10000,
        addOnStack: Number(settings.addOnStack) || 15000,
        blinds: settings.blinds.map(b => ({
          smallBlind: Number(b.smallBlind) || 0,
          bigBlind: Number(b.bigBlind) || 0,
          ante: Number(b.ante) || 0,
        })).filter(b => b.smallBlind > 0 && b.bigBlind > 0),
    };

    if (parsedSettings.blinds.length === 0) {
        parsedSettings.blinds = defaultBlinds;
    }

    setSettings(parsedSettings);

    gameStartTimeRef.current = new Date();
    totalPausedTimeRef.current = 0;
    const secondsToLastLevel = (parsedSettings.blinds.length - 1) * parsedSettings.levelDuration * 60;
    const eta = new Date(gameStartTimeRef.current.getTime() + secondsToLastLevel * 1000);
    setLastLevelEta(eta);
    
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
    setGameState(prev => {
        const isNowPaused = !prev.isPaused;
        if (isNowPaused) {
            pauseStartTimeRef.current = Date.now();
        } else if (pauseStartTimeRef.current) {
            const pauseDuration = (Date.now() - pauseStartTimeRef.current) / 1000;
            totalPausedTimeRef.current += pauseDuration;
            pauseStartTimeRef.current = null;
        }

        return {
            ...prev,
            isPaused: isNowPaused,
            breakTime: 0,
        };
    });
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
    setLastLevelEta(null);
    gameStartTimeRef.current = null;
    totalPausedTimeRef.current = 0;
    pauseStartTimeRef.current = null;
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close();
    }
    audioContextRef.current = null;
  };

  const handlePlayerCount = (amount: number) => {
    setGameState(prev => ({ ...prev, players: Math.max(0, prev.players + amount) }));
  };
  
  const handleRebuy = (amount: number) => {
    setGameState(prev => ({...prev, rebuys: Math.max(0, prev.rebuys + amount)}));
  }

  const handleAddOn = (amount: number) => {
    setGameState(prev => ({...prev, addOns: Math.max(0, prev.addOns + amount)}));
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
                            <TableHead className="w-1/5">Level</TableHead>
                            <TableHead className="w-1/4">Small Blind</TableHead>
                            <TableHead className="w-1/4">Big Blind</TableHead>
                            <TableHead className="w-1/4">Ante</TableHead>
                            <TableHead className="w-auto"></TableHead>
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
                                    <Input type="number" value={level.ante} onChange={(e) => handleBlindChange(index, 'ante', e.target.value)} className="h-8"/>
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

  const levelTimerColor = gameState.levelTime <= 60 && !gameState.isPaused ? 'text-red-500' : 'text-accent';

  return (
    <div className="space-y-4 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <h1 className="text-4xl font-bold tracking-tighter text-accent flex items-center gap-3"><AceOfSpadesIcon className="h-10 w-10"/>Poker Królewski</h1>
        <div className="flex gap-2">
            <Button onClick={togglePause} size="default" className="w-[120px] bg-accent hover:bg-accent/90 text-accent-foreground">
              {gameState.isPaused ? <Play className="mr-2" /> : <Pause className="mr-2" />}
              {gameState.isPaused ? 'Resume' : 'Pause'}
            </Button>
             <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="default" className="w-[120px]">
                  <Trash2 className="mr-2"/> Reset
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This action cannot be undone. This will permanently end the current game and reset all data.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleReset}>Yes, reset</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="md:col-span-1 grid grid-rows-2 gap-4">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Time Info</CardTitle>
                    <Clock size={20} className="text-muted-foreground"/>
                </CardHeader>
                <CardContent className="text-sm space-y-1">
                  <div className="flex justify-between"><span>Total Time:</span> <span className="font-bold">{formatTime(gameState.totalTime)}</span></div>
                  {gameStartTimeRef.current && <div className="flex justify-between"><span>Start Time:</span> <span className="font-bold">{gameStartTimeRef.current.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>}
                  {lastLevelEta && <div className="flex justify-between"><span>Final Level ({settings.blinds.length}) ETA:</span> <span className="font-bold">{lastLevelEta.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span></div>}
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">Blinds / Ante</CardTitle>
                    <Layers size={20} className="text-muted-foreground" />
                </CardHeader>
                <CardContent>
                    <p className="text-2xl font-bold">{currentBlinds.smallBlind.toLocaleString()} / {currentBlinds.bigBlind.toLocaleString()}</p>
                    <p className="text-lg">Ante: {currentBlinds.ante.toLocaleString()}</p>
                    {nextBlinds && <p className="text-sm text-muted-foreground">Next: {nextBlinds.smallBlind.toLocaleString()} / {nextBlinds.bigBlind.toLocaleString()} (Ante: {nextBlinds.ante.toLocaleString()})</p>}
                </CardContent>
            </Card>
        </div>
        <div className="md:col-span-2 p-6 rounded-lg bg-card flex flex-col justify-center items-center space-y-2">
            {gameState.isPaused ? (
                <div className="text-center">
                    <p className="text-4xl font-bold text-yellow-400">Break</p>
                    <p className="text-6xl font-bold tracking-tighter text-yellow-300">{formatTime(gameState.breakTime)}</p>
                </div>
            ) : (
              <>
                <p className="text-4xl font-medium text-muted-foreground text-center">
                    Level <span className="text-5xl font-bold text-foreground">{gameState.currentLevel}</span>
                    <span className="text-3xl text-muted-foreground">/{settings.blinds.length}</span>
                </p>
                <p className={`text-7xl font-bold tracking-tighter ${levelTimerColor}`}>{formatTime(gameState.levelTime)}</p>
                <Progress value={progressValue} className="w-full h-3 [&>div]:bg-accent transition-all duration-1000 ease-linear"/>
              </>
            )}
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard icon={<Users size={20}/>} label="Players" value={gameState.players}>
           <div className="flex w-full gap-2">
            <Button variant="outline" size="sm" onClick={() => handlePlayerCount(-1)} disabled={gameState.players <= 0}><span className="sr-only">Remove player</span><Minus/></Button>
            <Button variant="outline" size="sm" onClick={() => handlePlayerCount(1)}><span className="sr-only">Add player</span><Plus/></Button>
           </div>
        </StatCard>
        <StatCard icon={<Repeat size={20}/>} label="Rebuys" value={gameState.rebuys}>
            <div className="flex w-full gap-2">
              <Button variant="outline" size="sm" onClick={() => handleRebuy(-1)} disabled={gameState.rebuys <= 0}><span className="sr-only">Remove Rebuy</span><Minus/></Button>
              <Button variant="outline" size="sm" onClick={() => handleRebuy(1)}><span className="sr-only">Add Rebuy</span><Plus/></Button>
            </div>
        </StatCard>
        <StatCard icon={<PlusCircle size={20}/>} label="Add-ons" value={gameState.addOns}>
           <div className="flex w-full gap-2">
            <Button variant="outline" size="sm" onClick={() => handleAddOn(-1)} disabled={gameState.addOns <= 0}><span className="sr-only">Remove Add-on</span><Minus/></Button>
            <Button variant="outline" size="sm" onClick={() => handleAddOn(1)}><span className="sr-only">Add Add-on</span><Plus/></Button>
           </div>
        </StatCard>
        <StatCard icon={<Sigma size={20}/>} label="Total Chips" value={totalChips.toLocaleString()} />
        <StatCard icon={<BarChart size={20}/>} label="Average Stack" value={averageStack.toLocaleString()} />
      </div>

    </div>
  );
}
