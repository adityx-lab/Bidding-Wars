import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

export interface SeedPlayer {
  name: string;
  country: string;
  countryCode: string;
  isOverseas: boolean;
  role: 'BAT' | 'BOWL' | 'AR' | 'WK';
  auctionSet: 'M1' | 'M2' | 'BA1' | 'BA2' | 'WK1' | 'AR1' | 'AR2' | 'FA1' | 'FA2' | 'SP1' | 'UC1' | 'UC2';
  battingStyle: string;
  bowlingStyle: string;
  basePriceLakhs: number;
  overallRating: number;
  age: number;
  isCapped: boolean;
  matches: number;
  runs: number;
  strikeRate: number;
  average: number;
  wickets: number;
  economy: number;
  bestBowling: string | null;
  highlight: string | null;
  previousFranchiseCode: string | null;
}

const COUNTRY_CODE: Record<string, string> = {
  India: 'IN',
  Australia: 'AU',
  England: 'GB',
  'South Africa': 'ZA',
  'New Zealand': 'NZ',
  'West Indies': 'JM',
  Afghanistan: 'AF',
  'Sri Lanka': 'LK',
  Bangladesh: 'BD',
  Zimbabwe: 'ZW',
};

function make(
  name: string,
  country: string,
  role: SeedPlayer['role'],
  auctionSet: SeedPlayer['auctionSet'],
  battingStyle: string,
  bowlingStyle: string,
  basePriceLakhs: number,
  overallRating: number,
  age: number,
  isCapped: boolean,
  matches: number,
  runs: number,
  strikeRate: number,
  average: number,
  wickets: number,
  economy: number,
  bestBowling: string | null,
  highlight: string,
  previousFranchiseCode: string | null,
): SeedPlayer {
  return {
    name,
    country,
    countryCode: COUNTRY_CODE[country] ?? 'IN',
    isOverseas: country !== 'India',
    role,
    auctionSet,
    battingStyle,
    bowlingStyle,
    basePriceLakhs,
    overallRating,
    age,
    isCapped,
    matches,
    runs,
    strikeRate,
    average,
    wickets,
    economy,
    bestBowling,
    highlight,
    previousFranchiseCode,
  };
}

const PLAYERS: SeedPlayer[] = [
  // === MARQUEE SET 1 (M1) — 10 Superstars ===
  make('Virat Kohli', 'India', 'BAT', 'M1', 'Right-hand bat', 'Right-arm medium', 200, 96, 36, true, 252, 8004, 132.0, 38.7, 4, 8.8, null, 'All-time leading IPL run-scorer', 'RCB'),
  make('Jasprit Bumrah', 'India', 'BOWL', 'M1', 'Right-hand bat', 'Right-arm fast', 200, 96, 31, true, 133, 69, 63.3, 11.5, 165, 7.3, '5/10', 'Premier death-overs fast bowler', 'MI'),
  make('Suryakumar Yadav', 'India', 'BAT', 'M1', 'Right-hand bat', 'Right-arm offbreak', 200, 94, 34, true, 150, 3594, 145.3, 32.1, 0, 0, null, '360-degree T20 batting phenomenon', 'MI'),
  make('Rashid Khan', 'Afghanistan', 'BOWL', 'M1', 'Right-hand bat', 'Right-arm legbreak', 200, 94, 26, true, 121, 545, 162.7, 15.6, 149, 6.8, '4/24', 'Unplayable mystery spinner & late hitter', 'GT'),
  make('Hardik Pandya', 'India', 'AR', 'M1', 'Right-hand bat', 'Right-arm fast-medium', 200, 93, 31, true, 137, 2525, 145.6, 28.7, 64, 9.1, '3/17', 'Elite pace all-rounder & proven leader', 'MI'),
  make('Heinrich Klaasen', 'South Africa', 'WK', 'M1', 'Right-hand bat', '—', 200, 93, 33, true, 35, 993, 168.3, 38.2, 0, 0, null, 'Most destructive spin-hitter in world cricket', 'SRH'),
  make('Pat Cummins', 'Australia', 'BOWL', 'M1', 'Right-hand bat', 'Right-arm fast', 200, 92, 31, true, 58, 515, 148.0, 18.4, 63, 8.7, '4/34', 'World-cup winning captain & clutch finisher', 'SRH'),
  make('Rishabh Pant', 'India', 'WK', 'M1', 'Left-hand bat', '—', 200, 92, 27, true, 111, 3284, 148.9, 35.3, 0, 0, null, 'Fearless left-handed keeper-captain', 'DC'),
  make('Ravindra Jadeja', 'India', 'AR', 'M1', 'Left-hand bat', 'Left-arm orthodox', 200, 92, 36, true, 240, 2959, 129.7, 27.4, 160, 7.6, '5/16', '3D icon: pinpoint spin, finishing & gun fielder', 'CSK'),
  make('Mitchell Starc', 'Australia', 'BOWL', 'M1', 'Left-hand bat', 'Left-arm fast', 200, 90, 35, true, 41, 105, 97.2, 13.1, 51, 8.2, '4/15', 'Big-match left-arm express striker', 'KKR'),

  // === MARQUEE SET 2 (M2) — 10 Superstars ===
  make('Sunil Narine', 'West Indies', 'AR', 'M2', 'Left-hand bat', 'Right-arm offbreak', 200, 93, 36, true, 177, 1534, 165.8, 17.6, 180, 6.7, '5/19', '3-time MVP — mystery spin & pinch hitter', 'KKR'),
  make('Jos Buttler', 'England', 'WK', 'M2', 'Right-hand bat', '—', 200, 92, 34, true, 107, 3582, 147.5, 38.1, 0, 0, null, 'Seven-century T20 juggernaut at the top', 'RR'),
  make('Shubman Gill', 'India', 'BAT', 'M2', 'Right-hand bat', 'Right-arm offbreak', 200, 92, 25, true, 103, 3216, 135.7, 37.8, 0, 0, null, 'Franchise face & Orange Cap winner', 'GT'),
  make('Rohit Sharma', 'India', 'BAT', 'M2', 'Right-hand bat', 'Right-arm offbreak', 200, 91, 37, true, 257, 6628, 131.1, 29.7, 15, 8.0, '4/6', 'Five-title champion opener & skipper', 'MI'),
  make('Travis Head', 'Australia', 'BAT', 'M2', 'Left-hand bat', 'Right-arm offbreak', 200, 91, 31, true, 25, 772, 171.2, 36.8, 2, 9.8, '1/14', 'Relentless powerplay wrecker', 'SRH'),
  make('Nicholas Pooran', 'West Indies', 'WK', 'M2', 'Left-hand bat', '—', 200, 90, 29, true, 76, 1769, 162.3, 32.2, 0, 0, null, 'Cleanest six-hitter against pace & spin', 'LSG'),
  make('Trent Boult', 'New Zealand', 'BOWL', 'M2', 'Right-hand bat', 'Left-arm fast-medium', 200, 90, 35, true, 104, 85, 100.0, 10.6, 121, 8.3, '4/18', 'First-over swing specialist', 'RR'),
  make('KL Rahul', 'India', 'WK', 'M2', 'Right-hand bat', '—', 200, 89, 32, true, 132, 4683, 134.6, 45.5, 0, 0, null, 'Mr. Consistent — 45+ league average', 'LSG'),
  make('Arshdeep Singh', 'India', 'BOWL', 'M2', 'Left-hand bat', 'Left-arm medium-fast', 200, 89, 25, true, 65, 29, 70.7, 7.3, 76, 9.0, '5/32', 'India’s premier T20 left-arm death bowler', 'PBKS'),
  make('Shreyas Iyer', 'India', 'BAT', 'M2', 'Right-hand bat', 'Right-arm legbreak', 200, 88, 30, true, 115, 3127, 127.5, 32.2, 0, 0, null, 'Title-winning captain & spin anchor', 'KKR'),

  // === CAPPED BATTERS 1 (BA1) — 16 Players ===
  make('Yashasvi Jaiswal', 'India', 'BAT', 'BA1', 'Left-hand bat', 'Right-arm legbreak', 150, 90, 23, true, 52, 1607, 150.6, 32.1, 0, 0, null, 'Generational left-hand opener', 'RR'),
  make('Ruturaj Gaikwad', 'India', 'BAT', 'BA1', 'Right-hand bat', 'Right-arm offbreak', 150, 89, 27, true, 66, 2380, 136.9, 41.8, 0, 0, null, 'Silky classical stroke-maker & skipper', 'CSK'),
  make('Rinku Singh', 'India', 'BAT', 'BA1', 'Left-hand bat', 'Right-arm offbreak', 100, 87, 27, true, 45, 893, 143.3, 30.8, 0, 0, null, 'Clutch finisher — five sixes legend', 'KKR'),
  make('Abhishek Sharma', 'India', 'BAT', 'BA1', 'Left-hand bat', 'Left-arm orthodox', 100, 87, 24, true, 63, 1377, 155.2, 25.5, 11, 8.1, '2/4', 'Six-hitting southpaw & handy spin', 'SRH'),
  make('Tilak Varma', 'India', 'BAT', 'BA1', 'Left-hand bat', 'Right-arm offbreak', 100, 86, 22, true, 38, 1156, 146.3, 39.9, 0, 0, null, 'Ice-cool middle-order prodigy', 'MI'),
  make('Rajat Patidar', 'India', 'BAT', 'BA1', 'Right-hand bat', 'Right-arm offbreak', 100, 86, 31, true, 27, 799, 158.8, 34.7, 0, 0, null, 'Fearless spin destroyer at No. 3', 'RCB'),
  make('David Miller', 'South Africa', 'BAT', 'BA1', 'Left-hand bat', 'Right-arm offbreak', 150, 85, 35, true, 130, 2924, 139.2, 36.1, 0, 0, null, 'Proven ice-in-veins chase master', 'GT'),
  make('Sai Sudharsan', 'India', 'BAT', 'BA1', 'Left-hand bat', 'Right-arm legbreak', 75, 85, 23, true, 25, 1034, 139.2, 47.0, 0, 0, null, 'Fastest Indian to 1000 IPL runs', 'GT'),
  make('Faf du Plessis', 'South Africa', 'BAT', 'BA1', 'Right-hand bat', 'Right-arm legbreak', 150, 85, 40, true, 145, 4571, 136.4, 36.0, 0, 0, null, 'Athletic veteran opener & leader', 'RCB'),
  make('David Warner', 'Australia', 'BAT', 'BA1', 'Left-hand bat', 'Right-arm legbreak', 150, 84, 38, true, 184, 6565, 139.8, 40.5, 0, 0, null, 'Three-time Orange Cap legend', 'DC'),
  make('Tristan Stubbs', 'South Africa', 'BAT', 'BA1', 'Right-hand bat', 'Right-arm offbreak', 100, 85, 24, true, 18, 405, 179.2, 40.5, 3, 7.2, '2/11', 'Explosive 360-degree finisher', 'DC'),
  make('Shivam Dube', 'India', 'BAT', 'BA1', 'Left-hand bat', 'Right-arm medium', 100, 85, 31, true, 65, 1502, 146.7, 30.0, 5, 10.1, '2/15', 'Spin-bashing towering southpaw', 'CSK'),
  make('Shimron Hetmyer', 'West Indies', 'BAT', 'BA1', 'Left-hand bat', '—', 150, 83, 28, true, 72, 1243, 153.1, 30.3, 0, 0, null, 'High-impact death-overs finisher', 'RR'),
  make('Tim David', 'Australia', 'BAT', 'BA1', 'Right-hand bat', 'Right-arm offbreak', 150, 83, 28, true, 38, 659, 170.3, 30.0, 0, 0, null, 'Raw power finisher in the final five', 'MI'),
  make('Jake Fraser-McGurk', 'Australia', 'BAT', 'BA1', 'Right-hand bat', 'Right-arm legbreak', 100, 82, 22, true, 9, 330, 234.0, 36.7, 0, 0, null, '234 SR explosive breakout hitter', 'DC'),
  make('Aiden Markram', 'South Africa', 'BAT', 'BA1', 'Right-hand bat', 'Right-arm offbreak', 150, 82, 30, true, 44, 995, 129.7, 30.2, 2, 8.9, '1/18', 'Calm top-order anchor & tactician', 'SRH'),

  // === CAPPED BATTERS 2 (BA2) — 16 Players ===
  make('Ajinkya Rahane', 'India', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm medium', 100, 81, 36, true, 185, 4642, 123.4, 30.1, 1, 5.0, '1/5', 'Reinvented aggressive stroke-maker', 'CSK'),
  make('Devdutt Padikkal', 'India', 'BAT', 'BA2', 'Left-hand bat', 'Right-arm offbreak', 100, 80, 24, true, 64, 1559, 124.2, 25.6, 0, 0, null, 'Elegant left-handed top-order bat', 'LSG'),
  make('Rahul Tripathi', 'India', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm medium', 75, 81, 33, true, 95, 2236, 139.3, 26.9, 0, 0, null, 'All-action high-tempo No. 3 batter', 'SRH'),
  make('Nitish Rana', 'India', 'BAT', 'BA2', 'Left-hand bat', 'Right-arm offbreak', 100, 81, 31, true, 107, 2636, 135.0, 28.3, 10, 8.4, '2/11', 'Aggressive middle-order left-hander', 'KKR'),
  make('Kane Williamson', 'New Zealand', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm offbreak', 150, 82, 34, true, 79, 2128, 125.6, 35.5, 0, 0, null, 'Master technician & Orange Cap winner', 'GT'),
  make('Harry Brook', 'England', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm medium', 150, 82, 25, true, 11, 190, 123.4, 21.1, 0, 0, null, 'IPL centurion & future England icon', 'DC'),
  make('Rovman Powell', 'West Indies', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm medium-fast', 100, 80, 31, true, 27, 360, 146.9, 21.2, 1, 11.0, '1/18', 'Massive six-hitter & Windies skipper', 'RR'),
  make('Dewald Brevis', 'South Africa', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm legbreak', 75, 79, 21, true, 10, 230, 133.7, 23.0, 1, 8.0, '1/8', 'Fearless young Baby AB power hitter', 'MI'),
  make('Sherfane Rutherford', 'West Indies', 'BAT', 'BA2', 'Left-hand bat', 'Right-arm fast-medium', 75, 79, 26, true, 10, 106, 129.3, 17.7, 1, 9.8, '1/17', 'Crisp left-hand finisher & global T20 star', 'KKR'),
  make('Prithvi Shaw', 'India', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm offbreak', 75, 79, 25, true, 79, 1892, 147.5, 23.9, 0, 0, null, 'Blistering boundary-hitting opener', 'DC'),
  make('Mayank Agarwal', 'India', 'BAT', 'BA2', 'Right-hand bat', '—', 75, 78, 33, true, 127, 2661, 133.1, 22.9, 0, 0, null, 'Experienced Indian opening batter', 'SRH'),
  make('Manish Pandey', 'India', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm medium', 50, 77, 35, true, 171, 3850, 121.0, 29.2, 0, 0, null, 'First Indian to score an IPL hundred', 'KKR'),
  make('Sarfaraz Khan', 'India', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm legbreak', 75, 77, 27, true, 50, 585, 130.6, 22.5, 0, 0, null, 'Innovative sweep & reverse-sweep bat', 'DC'),
  make('Karun Nair', 'India', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm offbreak', 50, 76, 33, true, 76, 1496, 127.8, 23.8, 0, 0, null, 'Red-hot domestic run machine', 'RR'),
  make('Rilee Rossouw', 'South Africa', 'BAT', 'BA2', 'Left-hand bat', 'Right-arm offbreak', 100, 79, 35, true, 22, 473, 151.6, 24.9, 0, 0, null, 'High-strike-rate left-hand blaster', 'PBKS'),
  make('Steve Smith', 'Australia', 'BAT', 'BA2', 'Right-hand bat', 'Right-arm legbreak', 100, 79, 35, true, 103, 2485, 128.1, 34.5, 0, 0, null, 'Big-game anchor & tactical veteran', 'DC'),

  // === WICKETKEEPERS (WK1) — 16 Players ===
  make('Sanju Samson', 'India', 'WK', 'WK1', 'Right-hand bat', '—', 200, 89, 30, true, 168, 4419, 139.0, 30.7, 0, 0, null, 'Effortless lofted drive specialist & captain', 'RR'),
  make('MS Dhoni', 'India', 'WK', 'WK1', 'Right-hand bat', 'Right-arm medium', 200, 87, 43, true, 264, 5243, 137.5, 39.1, 0, 0, null, 'Iconic tactical mastermind & finisher', 'CSK'),
  make('Phil Salt', 'England', 'WK', 'WK1', 'Right-hand bat', '—', 150, 86, 28, true, 21, 653, 175.5, 34.4, 0, 0, null, 'Blistering powerplay enforcer', 'KKR'),
  make('Ishan Kishan', 'India', 'WK', 'WK1', 'Left-hand bat', '—', 150, 85, 26, true, 105, 2644, 135.9, 28.4, 0, 0, null, 'Dynamic left-hand top-order keeper', 'MI'),
  make('Quinton de Kock', 'South Africa', 'WK', 'WK1', 'Left-hand bat', '—', 150, 85, 32, true, 107, 3157, 134.2, 31.3, 0, 0, null, 'Aggressive left-handed keeper-opener', 'LSG'),
  make('Devon Conway', 'New Zealand', 'WK', 'WK1', 'Left-hand bat', '—', 150, 84, 33, true, 23, 924, 141.3, 48.6, 0, 0, null, 'Final MVP & ultra-reliable opener', 'CSK'),
  make('Jonny Bairstow', 'England', 'WK', 'WK1', 'Right-hand bat', '—', 150, 83, 35, true, 50, 1589, 144.5, 34.5, 0, 0, null, 'Explosive powerplay century maker', 'PBKS'),
  make('Josh Inglis', 'Australia', 'WK', 'WK1', 'Right-hand bat', '—', 100, 82, 29, true, 0, 0, 0, 0, 0, 0, null, 'World-class agile keeper & T20I centurion', 'PBKS'),
  make('Ryan Rickelton', 'South Africa', 'WK', 'WK1', 'Left-hand bat', '—', 100, 81, 28, true, 0, 0, 0, 0, 0, 0, null, 'SA20 golden bat winner & opener', 'MI'),
  make('Rahmanullah Gurbaz', 'Afghanistan', 'WK', 'WK1', 'Right-hand bat', '—', 100, 81, 23, true, 14, 289, 133.8, 22.2, 0, 0, null, 'Fearless young Afghan gloveman', 'KKR'),
  make('Jitesh Sharma', 'India', 'WK', 'WK1', 'Right-hand bat', '—', 75, 80, 31, true, 40, 730, 151.1, 22.8, 0, 0, null, 'Fearless lower-order striker', 'PBKS'),
  make('Shai Hope', 'West Indies', 'WK', 'WK1', 'Right-hand bat', '—', 75, 79, 31, true, 9, 183, 150.0, 22.9, 0, 0, null, 'Stylish middle-order keeper-batter', 'DC'),
  make('Dinesh Karthik', 'India', 'WK', 'WK1', 'Right-hand bat', '—', 100, 82, 39, true, 257, 4842, 135.4, 26.3, 0, 0, null, 'Legendary death-overs finisher', 'RCB'),
  make('Wriddhiman Saha', 'India', 'WK', 'WK1', 'Right-hand bat', '—', 75, 77, 40, true, 170, 2934, 127.6, 24.3, 0, 0, null, 'Safe glovework & powerplay spark', 'GT'),
  make('Alex Carey', 'Australia', 'WK', 'WK1', 'Left-hand bat', '—', 75, 77, 33, true, 3, 32, 110.3, 16.0, 0, 0, null, 'Dependable left-hand keeper-batter', 'DC'),
  make('Kusal Mendis', 'Sri Lanka', 'WK', 'WK1', 'Right-hand bat', '—', 75, 77, 29, true, 0, 0, 0, 0, 0, 0, null, 'Attacking top-order Lankan gloveman', 'GT'),

  // === ALL-ROUNDERS 1 (AR1) — 16 Players ===
  make('Andre Russell', 'West Indies', 'AR', 'AR1', 'Right-hand bat', 'Right-arm fast', 200, 91, 36, true, 127, 2484, 174.9, 29.2, 115, 9.3, '5/15', 'Highest career strike rate + wicket-taker', 'KKR'),
  make('Axar Patel', 'India', 'AR', 'AR1', 'Left-hand bat', 'Left-arm orthodox', 150, 89, 30, true, 150, 1653, 130.9, 21.5, 123, 7.3, '4/21', 'World-class economy & clutch batter', 'DC'),
  make('Ben Stokes', 'England', 'AR', 'AR1', 'Left-hand bat', 'Right-arm fast-medium', 200, 88, 33, true, 45, 935, 133.9, 24.6, 28, 8.6, '3/15', 'Big-stage match winner with bat & ball', 'CSK'),
  make('Glenn Maxwell', 'Australia', 'AR', 'AR1', 'Right-hand bat', 'Right-arm offbreak', 200, 86, 36, true, 134, 2771, 156.7, 24.7, 37, 8.3, '2/15', 'X-factor switch-hitter & handy off-spin', 'RCB'),
  make('Marcus Stoinis', 'Australia', 'AR', 'AR1', 'Right-hand bat', 'Right-arm medium', 150, 86, 35, true, 96, 1866, 142.0, 28.3, 43, 9.5, '4/15', 'Power-hitting middle-order enforcer', 'LSG'),
  make('Cameron Green', 'Australia', 'AR', 'AR1', 'Right-hand bat', 'Right-arm fast-medium', 150, 86, 25, true, 29, 707, 153.7, 41.6, 16, 9.1, '2/12', '6ft 6in high-ceiling pace all-rounder', 'RCB'),
  make('Sam Curran', 'England', 'AR', 'AR1', 'Left-hand bat', 'Left-arm medium-fast', 150, 85, 26, true, 59, 883, 136.5, 25.2, 58, 9.7, '4/11', 'Versatile left-arm seamer & floater', 'PBKS'),
  make('Venkatesh Iyer', 'India', 'AR', 'AR1', 'Left-hand bat', 'Right-arm medium', 150, 85, 30, true, 50, 1326, 137.1, 31.6, 3, 10.6, '2/29', 'Big-match knockout specialist', 'KKR'),
  make('Liam Livingstone', 'England', 'AR', 'AR1', 'Right-hand bat', 'Right-arm legbreak', 150, 84, 31, true, 39, 939, 162.5, 28.5, 11, 8.8, '3/27', '117m six-hitter & dual-spin option', 'PBKS'),
  make('Rachin Ravindra', 'New Zealand', 'AR', 'AR1', 'Left-hand bat', 'Left-arm orthodox', 150, 84, 25, true, 10, 222, 160.9, 22.2, 0, 0, null, 'Dynamic young Kiwi left-hand opener', 'CSK'),
  make('Mitchell Marsh', 'Australia', 'AR', 'AR1', 'Right-hand bat', 'Right-arm fast-medium', 150, 84, 33, true, 42, 665, 130.4, 20.2, 37, 8.5, '4/25', 'Aussie T20I captain & heavy hitter', 'DC'),
  make('Krunal Pandya', 'India', 'AR', 'AR1', 'Left-hand bat', 'Left-arm orthodox', 100, 83, 33, true, 127, 1647, 132.8, 22.0, 76, 7.4, '3/14', 'Three-title champion spin all-rounder', 'LSG'),
  make('Moeen Ali', 'England', 'AR', 'AR1', 'Left-hand bat', 'Right-arm offbreak', 100, 82, 37, true, 67, 1162, 141.5, 22.8, 35, 7.1, '4/26', 'Smooth left-hand No. 3 & tight off-spin', 'CSK'),
  make('Washington Sundar', 'India', 'AR', 'AR1', 'Left-hand bat', 'Right-arm offbreak', 100, 81, 25, true, 60, 378, 116.3, 14.5, 37, 7.5, '3/16', 'Powerplay choke off-spinner', 'SRH'),
  make('Marco Jansen', 'South Africa', 'AR', 'AR1', 'Right-hand bat', 'Left-arm fast', 100, 82, 24, true, 21, 66, 104.8, 13.2, 20, 9.6, '3/25', '6ft 8in left-arm bounce & lower-order bat', 'SRH'),
  make('Will Jacks', 'England', 'AR', 'AR1', 'Right-hand bat', 'Right-arm offbreak', 150, 83, 26, true, 8, 230, 175.6, 32.9, 2, 10.7, '1/22', '41-ball IPL centurion & off-spinner', 'RCB'),

  // === ALL-ROUNDERS 2 (AR2) — 14 Players ===
  make('Glenn Phillips', 'New Zealand', 'AR', 'AR2', 'Right-hand bat', 'Right-arm offbreak', 150, 82, 28, true, 8, 65, 135.4, 9.3, 2, 8.7, '1/10', 'Superhuman fielder & blistering hitter', 'SRH'),
  make('Daryl Mitchell', 'New Zealand', 'AR', 'AR2', 'Right-hand bat', 'Right-arm medium', 150, 81, 33, true, 15, 351, 138.2, 29.3, 1, 7.0, '1/14', 'Composed Kiwi middle-order engine', 'CSK'),
  make('Mitchell Santner', 'New Zealand', 'AR', 'AR2', 'Left-hand bat', 'Left-arm orthodox', 100, 82, 32, true, 18, 70, 106.1, 17.5, 15, 6.9, '2/15', 'Razor-tight defensive left-arm spinner', 'CSK'),
  make('Romario Shepherd', 'West Indies', 'AR', 'AR2', 'Right-hand bat', 'Right-arm fast-medium', 100, 80, 30, true, 10, 115, 182.5, 28.8, 4, 12.1, '1/14', '32-run single over finisher', 'MI'),
  make('Shardul Thakur', 'India', 'AR', 'AR2', 'Right-hand bat', 'Right-arm medium-fast', 100, 80, 33, true, 95, 307, 138.9, 12.3, 94, 9.2, '4/36', 'Lord of breakthroughs & handy swinger', 'CSK'),
  make('Deepak Hooda', 'India', 'AR', 'AR2', 'Right-hand bat', 'Right-arm offbreak', 75, 78, 29, true, 118, 1465, 129.4, 18.3, 10, 8.5, '2/22', 'Experienced Indian middle-order hitter', 'LSG'),
  make('Sikandar Raza', 'Zimbabwe', 'AR', 'AR2', 'Right-hand bat', 'Right-arm offbreak', 75, 80, 38, true, 9, 182, 133.8, 26.0, 3, 9.8, '1/19', 'Clutch T20 global league superstar', 'PBKS'),
  make('Azmatullah Omarzai', 'Afghanistan', 'AR', 'AR2', 'Right-hand bat', 'Right-arm medium-fast', 75, 80, 24, true, 7, 42, 127.3, 14.0, 4, 8.9, '2/27', 'Rising seam all-rounder', 'GT'),
  make('Rahul Tewatia', 'India', 'AR', 'AR2', 'Left-hand bat', 'Right-arm legbreak', 100, 82, 31, true, 93, 1013, 134.9, 25.3, 32, 7.9, '3/18', 'Miracle chase finisher under pressure', 'GT'),
  make('Shahrukh Khan', 'India', 'AR', 'AR2', 'Right-hand bat', 'Right-arm offbreak', 75, 79, 29, true, 40, 553, 139.6, 20.5, 0, 0, null, 'Tall clean power-hitter at No. 6', 'GT'),
  make('Mohammad Nabi', 'Afghanistan', 'AR', 'AR2', 'Right-hand bat', 'Right-arm offbreak', 75, 79, 39, true, 24, 215, 139.6, 14.3, 15, 7.1, '4/11', 'Veteran off-spin all-rounder', 'MI'),
  make('Jason Holder', 'West Indies', 'AR', 'AR2', 'Right-hand bat', 'Right-arm fast-medium', 100, 78, 33, true, 46, 259, 120.5, 11.3, 53, 8.6, '4/52', 'Tall bounce seamer & big-hitter', 'RR'),
  make('Vijay Shankar', 'India', 'AR', 'AR2', 'Right-hand bat', 'Right-arm medium', 50, 76, 33, true, 72, 1115, 128.9, 25.3, 9, 8.6, '2/19', 'Solid Indian pace all-rounder option', 'GT'),
  make('Jacob Bethell', 'England', 'AR', 'AR2', 'Left-hand bat', 'Left-arm orthodox', 75, 78, 21, true, 0, 0, 0, 0, 0, 0, null, 'Electric young English multi-format star', 'RCB'),

  // === FAST BOWLERS 1 (FA1) — 16 Players ===
  make('Mohammed Shami', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm fast', 200, 89, 34, true, 110, 74, 92.5, 7.4, 127, 8.4, '4/11', 'Razor-sharp seam & Purple Cap winner', 'GT'),
  make('Kagiso Rabada', 'South Africa', 'BOWL', 'FA1', 'Left-hand bat', 'Right-arm fast', 200, 88, 29, true, 80, 206, 103.5, 13.7, 117, 8.5, '4/21', 'Fastest to 100 IPL wickets', 'PBKS'),
  make('Jofra Archer', 'England', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm fast', 200, 88, 29, true, 40, 199, 155.5, 15.3, 48, 7.4, '3/15', '150+ kph thunderbolts & former MVP', 'MI'),
  make('Matheesha Pathirana', 'Sri Lanka', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm sling fast', 150, 87, 22, true, 20, 0, 0, 0, 34, 7.9, '4/28', 'Unpickable slingy yorker sensation', 'CSK'),
  make('Josh Hazlewood', 'Australia', 'BOWL', 'FA1', 'Left-hand bat', 'Right-arm fast-medium', 150, 87, 33, true, 27, 19, 76.0, 9.5, 35, 8.1, '4/25', 'Relentless metronomic bounce & control', 'RCB'),
  make('Mohammed Siraj', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm fast', 150, 85, 30, true, 93, 109, 88.6, 12.1, 93, 8.7, '4/21', 'Fiery new-ball aggressor', 'RCB'),
  make('Bhuvneshwar Kumar', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm medium-fast', 150, 84, 34, true, 176, 306, 95.3, 9.3, 181, 7.6, '5/19', '2-time Purple Cap swing veteran', 'SRH'),
  make('Harshal Patel', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm medium-fast', 150, 84, 34, true, 106, 251, 130.7, 10.9, 135, 8.7, '5/27', '2-time Purple Cap slower-ball ace', 'PBKS'),
  make('T Natarajan', 'India', 'BOWL', 'FA1', 'Left-hand bat', 'Left-arm medium-fast', 100, 83, 33, true, 61, 3, 60.0, 3.0, 67, 8.8, '4/19', 'Yorker king in the final four overs', 'SRH'),
  make('Anrich Nortje', 'South Africa', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm express fast', 150, 83, 31, true, 46, 49, 111.4, 9.8, 60, 9.0, '3/33', '156 kph raw pace enforcer', 'DC'),
  make('Prasidh Krishna', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm fast', 150, 83, 28, true, 51, 9, 52.9, 9.0, 49, 8.9, '4/30', 'Hit-the-deck tall Indian quick', 'RR'),
  make('Lockie Ferguson', 'New Zealand', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm express fast', 150, 82, 33, true, 45, 68, 128.3, 13.6, 46, 8.9, '4/28', 'Middle-overs 150 kph enforcer', 'RCB'),
  make('Deepak Chahar', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm medium', 150, 82, 32, true, 81, 80, 129.0, 11.4, 77, 8.0, '4/13', 'Powerplay swing specialist', 'CSK'),
  make('Khaleel Ahmed', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Left-arm medium-fast', 100, 82, 27, true, 57, 1, 50.0, 1.0, 74, 8.8, '3/21', 'Sharp left-arm powerplay wicket-taker', 'DC'),
  make('Mukesh Kumar', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm fast-medium', 100, 81, 31, true, 20, 10, 71.4, 10.0, 24, 10.3, '3/30', 'Accurate Indian death-overs seamer', 'DC'),
  make('Avesh Khan', 'India', 'BOWL', 'FA1', 'Right-hand bat', 'Right-arm fast-medium', 75, 80, 28, true, 63, 42, 131.2, 14.0, 74, 8.9, '4/24', 'Hard-length middle-overs wicket-taker', 'RR'),

  // === FAST BOWLERS 2 (FA2) — 16 Players ===
  make('Gerald Coetzee', 'South Africa', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm fast', 100, 82, 24, true, 10, 14, 73.7, 7.0, 13, 10.2, '4/34', 'All-heart young Proteas strike quick', 'MI'),
  make('Mustafizur Rahman', 'Bangladesh', 'BOWL', 'FA2', 'Left-hand bat', 'Left-arm fast-medium', 100, 82, 29, true, 57, 13, 61.9, 6.5, 61, 8.1, '4/29', 'Deceptive cutter master at death', 'CSK'),
  make('Sandeep Sharma', 'India', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm medium', 75, 81, 31, true, 127, 54, 80.6, 9.0, 137, 7.9, '5/18', 'Five-for hero & pinpoint yorker vet', 'RR'),
  make('Tushar Deshpande', 'India', 'BOWL', 'FA2', 'Left-hand bat', 'Right-arm fast-medium', 75, 80, 29, true, 36, 21, 95.5, 10.5, 42, 9.6, '4/27', 'CSK leading wicket-taker across 2 seasons', 'CSK'),
  make('Nathan Ellis', 'Australia', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm fast-medium', 100, 81, 30, true, 16, 19, 105.6, 9.5, 18, 8.6, '4/30', 'Crafty T20 death-overs specialist', 'PBKS'),
  make('Spencer Johnson', 'Australia', 'BOWL', 'FA2', 'Left-hand bat', 'Left-arm fast', 100, 79, 29, true, 5, 0, 0, 0, 4, 9.4, '2/25', '145 kph left-arm Aussie prospect', 'GT'),
  make('Naveen-ul-Haq', 'Afghanistan', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm medium-fast', 100, 80, 25, true, 18, 12, 80.0, 6.0, 25, 9.2, '4/38', 'Street-smart slower-ball specialist', 'LSG'),
  make('Fazalhaq Farooqi', 'Afghanistan', 'BOWL', 'FA2', 'Right-hand bat', 'Left-arm fast-medium', 100, 80, 24, true, 7, 2, 100.0, 2.0, 6, 9.1, '2/31', 'T20 World Cup leading wicket-taker', 'SRH'),
  make('Nuwan Thushara', 'Sri Lanka', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm sling fast', 75, 79, 30, true, 7, 0, 0, 0, 8, 9.9, '3/28', 'Slingy Malinga-action pace strike option', 'MI'),
  make('Alzarri Joseph', 'West Indies', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm fast', 100, 78, 28, true, 22, 27, 81.8, 9.0, 21, 9.6, '6/12', 'Holds best-ever IPL bowling figures (6/12)', 'RCB'),
  make('Mohit Sharma', 'India', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm medium-fast', 75, 79, 36, true, 112, 122, 108.9, 10.2, 132, 8.6, '5/10', 'Sensational death-overs resurgence', 'GT'),
  make('Jaydev Unadkat', 'India', 'BOWL', 'FA2', 'Right-hand bat', 'Left-arm medium-fast', 50, 77, 33, true, 105, 198, 118.6, 13.2, 99, 9.0, '5/25', 'Experienced left-arm cutter veteran', 'SRH'),
  make('Ishant Sharma', 'India', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm fast-medium', 75, 78, 36, true, 110, 58, 86.6, 9.7, 92, 8.2, '5/12', 'Tall bouncy new-ball veteran', 'DC'),
  make('Umesh Yadav', 'India', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm fast', 75, 77, 37, true, 148, 127, 96.2, 9.8, 144, 8.5, '4/23', 'Proven 140+ kph powerplay striker', 'GT'),
  make('Reece Topley', 'England', 'BOWL', 'FA2', 'Right-hand bat', 'Left-arm fast-medium', 100, 79, 30, true, 5, 3, 100.0, 3.0, 5, 10.9, '2/34', '6ft 7in English left-arm swinger', 'RCB'),
  make('Akash Deep', 'India', 'BOWL', 'FA2', 'Right-hand bat', 'Right-arm fast-medium', 75, 79, 28, true, 8, 19, 118.8, 9.5, 7, 11.4, '3/45', 'Skiddy heavy-ball Indian Test quick', 'RCB'),

  // === SPINNERS (SP1) — 16 Players ===
  make('Kuldeep Yadav', 'India', 'BOWL', 'SP1', 'Left-hand bat', 'Left-arm wrist spin', 150, 89, 30, true, 84, 183, 95.3, 16.6, 87, 8.1, '4/14', 'Lethal attacking left-arm wrist spinner', 'DC'),
  make('Yuzvendra Chahal', 'India', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm legbreak', 200, 89, 34, true, 160, 37, 43.0, 5.3, 205, 7.8, '5/40', 'All-time highest IPL wicket-taker (205)', 'RR'),
  make('Varun Chakravarthy', 'India', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm mystery spin', 150, 87, 33, true, 71, 24, 53.3, 6.0, 83, 7.6, '5/20', 'High-pace carrom-ball enforcer', 'KKR'),
  make('Wanindu Hasaranga', 'Sri Lanka', 'AR', 'SP1', 'Right-hand bat', 'Right-arm legbreak', 150, 85, 27, true, 26, 72, 97.3, 9.0, 35, 8.1, '5/18', 'Wicket-taking leg-spinner & pinch hitter', 'RCB'),
  make('Ravi Bishnoi', 'India', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm legbreak', 100, 84, 24, true, 66, 32, 65.3, 6.4, 63, 7.8, '3/24', 'Zippy wrong-un specialist', 'LSG'),
  make('Ravichandran Ashwin', 'India', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm offbreak', 150, 84, 38, true, 212, 800, 118.2, 13.8, 180, 7.1, '4/34', 'Tactical genius with 7.1 career economy', 'RR'),
  make('Noor Ahmad', 'Afghanistan', 'BOWL', 'SP1', 'Right-hand bat', 'Left-arm wrist spin', 100, 83, 20, true, 23, 15, 71.4, 5.0, 24, 8.0, '3/37', '20-year-old left-arm wrist spin phenom', 'GT'),
  make('Adam Zampa', 'Australia', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm legbreak', 150, 83, 32, true, 20, 13, 61.9, 4.3, 29, 7.9, '6/19', 'Australia’s premier white-ball leg-spinner', 'RR'),
  make('Maheesh Theekshana', 'Sri Lanka', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm mystery spin', 75, 80, 24, true, 27, 7, 46.7, 7.0, 25, 7.7, '4/33', 'Powerplay mystery off-spinner', 'CSK'),
  make('R Sai Kishore', 'India', 'BOWL', 'SP1', 'Left-hand bat', 'Left-arm orthodox', 75, 80, 28, true, 10, 13, 185.7, 13.0, 13, 8.3, '4/33', 'Tall attacking TN left-arm spinner', 'GT'),
  make('Rahul Chahar', 'India', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm legbreak', 75, 79, 25, true, 78, 127, 100.8, 11.5, 75, 7.7, '4/27', 'Two-time champion young leg-spinner', 'PBKS'),
  make('Adil Rashid', 'England', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm legbreak', 100, 81, 36, true, 3, 22, 137.5, 22.0, 2, 9.7, '2/42', 'England’s white-ball wicket machine', 'SRH'),
  make('Keshav Maharaj', 'South Africa', 'BOWL', 'SP1', 'Right-hand bat', 'Left-arm orthodox', 75, 79, 34, true, 2, 0, 0, 0, 2, 6.5, '2/23', 'Surgical left-arm control spinner', 'RR'),
  make('AM Ghazanfar', 'Afghanistan', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm offbreak', 75, 79, 18, true, 0, 0, 0, 0, 0, 0, null, 'Teenage Afghan mystery-spin sensation', 'KKR'),
  make('Mujeeb Ur Rahman', 'Afghanistan', 'BOWL', 'SP1', 'Right-hand bat', 'Right-arm mystery spin', 75, 79, 23, true, 19, 10, 111.1, 10.0, 19, 8.2, '3/27', 'Powerplay finger-spin threat', 'KKR'),
  make('Tabraiz Shamsi', 'South Africa', 'BOWL', 'SP1', 'Right-hand bat', 'Left-arm wrist spin', 75, 78, 34, true, 5, 2, 66.7, 2.0, 3, 9.3, '1/36', 'Aggressive wrist-spin wicket taker', 'RR'),

  // === UNCAPPED STARS 1 (UC1) — 18 Players ===
  make('Riyan Parag', 'India', 'AR', 'UC1', 'Right-hand bat', 'Right-arm legbreak', 75, 83, 23, false, 70, 1173, 135.1, 24.4, 4, 10.6, '1/7', 'Breakout 573-run middle-order season', 'RR'),
  make('Nitish Kumar Reddy', 'India', 'AR', 'UC1', 'Right-hand bat', 'Right-arm medium-fast', 50, 82, 21, false, 15, 303, 142.9, 33.7, 3, 11.6, '2/33', 'Emerging Player of the Season', 'SRH'),
  make('Mayank Yadav', 'India', 'BOWL', 'UC1', 'Right-hand bat', 'Right-arm express fast', 50, 81, 22, false, 4, 0, 0, 0, 7, 7.0, '3/14', '156.7 kph raw pace sensation', 'LSG'),
  make('Harshit Rana', 'India', 'BOWL', 'UC1', 'Right-hand bat', 'Right-arm fast', 50, 81, 22, false, 21, 2, 100.0, 2.0, 25, 9.0, '3/24', 'Fiery hit-the-deck champion pacer', 'KKR'),
  make('Dhruv Jurel', 'India', 'WK', 'UC1', 'Right-hand bat', '—', 50, 79, 23, false, 27, 347, 151.5, 23.1, 0, 0, null, 'Composed finisher & slick glovework', 'RR'),
  make('Shashank Singh', 'India', 'BAT', 'UC1', 'Right-hand bat', 'Right-arm medium', 50, 79, 33, false, 24, 423, 161.4, 38.5, 0, 0, null, 'Clutch finisher averaging 44+ in 2024', 'PBKS'),
  make('Yash Dayal', 'India', 'BOWL', 'UC1', 'Left-hand bat', 'Left-arm medium-fast', 30, 77, 27, false, 28, 0, 0, 0, 28, 9.6, '3/40', 'Left-arm new-ball & ice-cold final over', 'RCB'),
  make('Ashutosh Sharma', 'India', 'BAT', 'UC1', 'Right-hand bat', 'Right-arm medium', 30, 76, 26, false, 11, 189, 167.3, 27.0, 0, 0, null, 'Fearless death-overs six machine', 'PBKS'),
  make('Nehal Wadhera', 'India', 'BAT', 'UC1', 'Left-hand bat', 'Right-arm legbreak', 30, 76, 24, false, 20, 350, 140.0, 23.3, 0, 0, null, 'Clean left-handed middle-order talent', 'MI'),
  make('Ramandeep Singh', 'India', 'AR', 'UC1', 'Right-hand bat', 'Right-arm medium', 30, 76, 27, false, 20, 170, 170.0, 24.3, 6, 9.0, '3/20', 'Electric fielder & 200 SR finisher', 'KKR'),
  make('Abishek Porel', 'India', 'WK', 'UC1', 'Left-hand bat', '—', 30, 75, 22, false, 18, 360, 151.3, 25.7, 0, 0, null, 'Dynamic young keeper-opener', 'DC'),
  make('Suyash Sharma', 'India', 'BOWL', 'UC1', 'Right-hand bat', 'Right-arm legbreak', 30, 74, 21, false, 13, 0, 0, 0, 10, 8.6, '3/30', 'Skiddy young leg-spinner', 'KKR'),
  make('Naman Dhir', 'India', 'AR', 'UC1', 'Right-hand bat', 'Right-arm offbreak', 30, 77, 25, false, 7, 140, 177.2, 23.3, 0, 0, null, 'Explosive young top-order clean striker', 'MI'),
  make('Angkrish Raghuvanshi', 'India', 'BAT', 'UC1', 'Right-hand bat', 'Left-arm orthodox', 30, 76, 20, false, 10, 163, 155.2, 23.3, 0, 0, null, 'Stylish teenage stroke-maker', 'KKR'),
  make('Ayush Badoni', 'India', 'BAT', 'UC1', 'Right-hand bat', 'Right-arm offbreak', 30, 77, 25, false, 42, 634, 134.0, 24.4, 2, 6.0, '1/5', '360-degree reliable middle-order finisher', 'LSG'),
  make('Priyansh Arya', 'India', 'BAT', 'UC1', 'Left-hand bat', 'Right-arm offbreak', 30, 75, 23, false, 0, 0, 0, 0, 0, 0, null, 'Six-sixes-in-an-over DPL breakout star', 'PBKS'),
  make('Sameer Rizvi', 'India', 'BAT', 'UC1', 'Right-hand bat', 'Right-arm offbreak', 30, 74, 21, false, 8, 51, 118.6, 12.8, 0, 0, null, 'Fearless young spin-hitter', 'CSK'),
  make('Vaibhav Suryavanshi', 'India', 'BAT', 'UC1', 'Left-hand bat', 'Left-arm orthodox', 30, 73, 14, false, 0, 0, 0, 0, 0, 0, null, 'Record-breaking teenage batting prodigy', 'RR'),

  // === UNCAPPED STARS 2 (UC2) — 16 Players ===
  make('Prabhsimran Singh', 'India', 'WK', 'UC2', 'Right-hand bat', '—', 50, 78, 24, false, 34, 756, 146.2, 22.9, 0, 0, null, 'Explosive opener & IPL centurion', 'PBKS'),
  make('Shahbaz Ahmed', 'India', 'AR', 'UC2', 'Left-hand bat', 'Left-arm orthodox', 50, 78, 30, false, 55, 536, 123.5, 19.1, 21, 9.2, '3/7', 'Clutch left-arm spin all-rounder', 'SRH'),
  make('Abdul Samad', 'India', 'BAT', 'UC2', 'Right-hand bat', 'Right-arm legbreak', 50, 77, 23, false, 50, 577, 146.1, 19.2, 2, 13.0, '1/9', 'High-velocity back-end six hitter', 'SRH'),
  make('Vaibhav Arora', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm fast-medium', 30, 77, 27, false, 22, 6, 60.0, 6.0, 19, 9.2, '3/27', 'New-ball outswing striker', 'KKR'),
  make('Mohsin Khan', 'India', 'BOWL', 'UC2', 'Left-hand bat', 'Left-arm fast-medium', 50, 78, 26, false, 24, 24, 92.3, 12.0, 27, 8.5, '4/16', 'Tall bounce left-arm quick', 'LSG'),
  make('Rasikh Salam', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm fast-medium', 30, 77, 24, false, 11, 22, 104.8, 11.0, 9, 10.7, '3/34', 'Skiddy back-of-length death bowler', 'DC'),
  make('Akash Madhwal', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm fast-medium', 30, 76, 31, false, 13, 4, 80.0, 4.0, 19, 9.7, '5/5', 'Playoff 5/5 yorker specialist', 'MI'),
  make('Yash Thakur', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm fast-medium', 30, 75, 26, false, 19, 0, 0, 0, 24, 10.1, '5/30', 'Consistent wide-yorker death pacer', 'LSG'),
  make('Umran Malik', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm express fast', 50, 76, 25, false, 26, 23, 85.2, 11.5, 29, 9.4, '5/25', '157 kph pure raw pace threat', 'SRH'),
  make('Anuj Rawat', 'India', 'WK', 'UC2', 'Left-hand bat', '—', 30, 74, 25, false, 24, 318, 119.1, 19.9, 0, 0, null, 'Agile left-hand keeper-finisher', 'RCB'),
  make('Vyshak Vijaykumar', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm fast-medium', 30, 75, 27, false, 11, 14, 107.7, 7.0, 13, 10.5, '3/20', 'Knuckle-ball & wide-yorker specialist', 'RCB'),
  make('Kartik Tyagi', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm fast', 30, 74, 24, false, 20, 4, 40.0, 4.0, 15, 10.1, '2/29', 'Famous final-over defense winner', 'GT'),
  make('Mayank Markande', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm legbreak', 30, 75, 27, false, 37, 50, 96.2, 12.5, 37, 8.9, '4/15', 'Attacking googly-heavy leg-spinner', 'SRH'),
  make('Swapnil Singh', 'India', 'AR', 'UC2', 'Right-hand bat', 'Left-arm orthodox', 30, 74, 33, false, 14, 51, 137.8, 10.2, 7, 8.9, '2/28', 'Season-turnaround powerplay spinner', 'RCB'),
  make('Manimaran Siddharth', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Left-arm orthodox', 30, 73, 26, false, 5, 0, 0, 0, 1, 7.9, '1/29', 'Economical TNPL new-ball left-arm spinner', 'LSG'),
  make('Anshul Kamboj', 'India', 'BOWL', 'UC2', 'Right-hand bat', 'Right-arm fast-medium', 30, 74, 24, false, 3, 2, 100.0, 2.0, 2, 11.4, '1/42', 'Ranji 10-wicket inning breakout quick', 'MI'),
];

async function main() {
  console.log(`Seeding ${PLAYERS.length} cricket players into Bidding Wars DB...`);

  // Verify no duplicate names
  const seen = new Set<string>();
  for (const p of PLAYERS) {
    if (seen.has(p.name)) {
      throw new Error(`Duplicate player in seed: ${p.name}`);
    }
    seen.add(p.name);
  }

  // Upsert all players
  for (const p of PLAYERS) {
    await prisma.player.upsert({
      where: { name: p.name },
      update: p,
      create: p,
    });
  }

  const count = await prisma.player.count();
  console.log(`Done! Total players in database: ${count}`);
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
