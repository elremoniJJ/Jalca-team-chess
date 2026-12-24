import type { Principal } from '@icp-sdk/core/principal';
import type { ActorMethod } from '@icp-sdk/core/agent';
import type { IDL } from '@icp-sdk/core/candid';

export interface AdminCompetitionDate {
  'sunday' : Timestamp,
  'poolE8s' : bigint,
}
export interface AdminCompetitionDetail {
  'runnerUpName' : [] | [string],
  'runnerUpWins' : [] | [bigint],
  'paid' : Array<AdminPrizeEntry>,
  'unclaimed' : Array<AdminPrizeEntry>,
  'winnerName' : [] | [string],
  'winnerWins' : [] | [bigint],
  'sunday' : Timestamp,
  'poolE8s' : bigint,
  'paying' : Array<AdminPrizeEntry>,
  'firstPrizeE8s' : bigint,
}
export interface AdminPrizeEntry {
  'rank' : bigint,
  'recipient' : [] | [Principal],
  'blockIndex' : [] | [bigint],
  'amountE8s' : bigint,
}
export interface AdminPrizeOverview {
  'pool' : PrizePool,
  'archivedCompetitionCount' : bigint,
}
export interface AdminPrizeOverview__1 { 'rows' : Array<AdminPrizeRow> }
export interface AdminPrizeRow {
  'paid' : Array<AdminPrizeEntry>,
  'unclaimed' : Array<AdminPrizeEntry>,
  'competition' : Timestamp,
  'paying' : Array<AdminPrizeEntry>,
}
export type AllocationResult = { 'ok' : SundayAllocationStatus } |
  { 'rejected' : Array<PrizeRejection> };
export interface Allowance {
  'allowance' : bigint,
  'expires_at' : [] | [bigint],
}
export type ApprovalResult = { 'ok' : ApprovalState } |
  { 'err' : string } |
  { 'consentError' : string };
export interface ApprovalState {
  'grantedAt' : Timestamp,
  'collection' : CollectionPrincipal,
  'player' : PseudoPrincipal,
  'granted' : boolean,
  'lastConsentError' : [] | [string],
  'spender' : SpenderPrincipal,
}
export type ApprovalStateResult = { 'ok' : ApprovalState } |
  { 'err' : string };
export interface ArchivedPrizePool {
  'sunday' : Timestamp,
  'poolE8s' : bigint,
  'firstPrizeE8s' : bigint,
}
export interface BackfillEntry {
  'runnerUpName' : [] | [string],
  'runnerUpWins' : [] | [bigint],
  'winnerName' : string,
  'winnerWins' : bigint,
  'sunday' : Timestamp,
}
export type BallsColourFamily = { 'Sandy' : null } |
  { 'Cloudy' : null } |
  { 'Grassy' : null } |
  { 'Fiery' : null } |
  { 'Wooden' : null };
export interface BetRecord {
  'id' : bigint,
  'bet' : BetSubmission,
  'timestamp' : Timestamp,
}
export interface BetSubmission {
  'pot' : Pot,
  'displayUsername' : string,
  'prediction' : Prediction,
  'anonymous' : boolean,
  'playerPrincipal' : PseudoPrincipal,
}
export interface BlockedSquare { 'owner' : Team, 'square' : bigint }
export interface BoardFrame {
  'kind' : string,
  'summoned' : Array<bigint>,
  'toSquare' : bigint,
  'fromSquare' : bigint,
  'caption' : string,
  'board' : string,
}
export interface BoardFrameList {
  'generation' : bigint,
  'frames' : Array<BoardFrame>,
}
export interface BotChoiceState {
  'canChoose' : boolean,
  'botName' : string,
  'chosen' : [] | [BotSetting],
}
export interface BotSetting { 'tier' : bigint, 'persona' : bigint }
export interface BurnAndPlayRequest {
  'tokenId' : bigint,
  'kind' : SpellKind,
  'spellName' : string,
  'gameNumber' : [] | [bigint],
}
export interface BurnAndPlayResult {
  'appliedColour' : [] | [BallsColourFamily],
  'castOutcome' : [] | [SpellCastOutcome],
  'tokenId' : bigint,
  'kind' : SpellKind,
  'team' : Team,
  'resolution' : [] | [SpellResolution],
  'removedSquares' : Array<bigint>,
  'spellCheckWin' : [] | [Team],
  'insufficientMaterial' : boolean,
  'appliedOpponentImage' : [] | [OpponentBoardImage],
  'spellName' : string,
  'legacyReason' : [] | [LegacyReason],
  'gameNumber' : [] | [bigint],
  'transformedSquares' : Array<bigint>,
}
export type BurnAndPlayResult2 = {
    'ok' : { 'burn' : BurnAndPlayResult, 'shieldState' : ShieldState }
  } |
  { 'err' : string };
export type BurnOutcome = { 'failed' : string } |
  { 'burnedWithSpell' : { 'spellName' : string, 'gameNumber' : bigint } } |
  { 'burnedLegacy' : LegacyReason };
export interface BurnRequest {
  'category' : BurnedSpellCategory,
  'spellName' : string,
  'gameNumber' : bigint,
}
export type BurnResult = { 'ok' : BurnStateSnapshot } |
  { 'err' : string };
export interface BurnStateSnapshot {
  'burnOccurredThisTurn' : boolean,
  'whiteWindow' : TeamWindow,
  'blackWindow' : TeamWindow,
  'burnedByTeam' : [] | [Team],
}
export interface BurnedSpell {
  'team' : Team,
  'category' : BurnedSpellCategory,
  'spellName' : string,
  'outcome' : SpellCastOutcome,
  'gameNumber' : bigint,
}
export type BurnedSpellCategory = { 'Balls' : null } |
  { 'Major' : null } |
  { 'Minor' : null } |
  { 'SubaoVe' : null };
export interface Cell { 'value' : Value, 'name' : string }
export interface ClaimResult {
  'state' : ClaimState,
  'blockIndex' : [] | [bigint],
  'message' : [] | [string],
  'amountE8s' : bigint,
}
export type ClaimState = { 'paid' : null } |
  { 'claimable' : null } |
  { 'paying' : null };
export type ClaimStatus = { 'expired' : null } |
  { 'claimable' : null };
export type CollectionPrincipal = string;
export interface CompFinalizeState {
  'liveEntryCount' : bigint,
  'lastFinalizedSunday' : Timestamp,
  'nextStart' : Timestamp,
  'isLive' : boolean,
  'currentStart' : Timestamp,
  'nextOrder' : bigint,
}
export interface CompStandingRow {
  'displayName' : string,
  'isMe' : boolean,
  'rank' : bigint,
  'wins' : bigint,
}
export interface CompStatus {
  'secondsRemaining' : bigint,
  'live' : boolean,
  'sunday' : Timestamp,
}
export interface DestinationInfo {
  'bound' : boolean,
  'chosen' : [] | [boolean],
}
export interface DiseasedPiece {
  'square' : bigint,
  'spreads' : boolean,
  'turnsLeft' : bigint,
}
export interface DrinkingAssignment {
  'capturedPiece' : PieceType,
  'trigger' : [] | [TriggerType],
  'lostTeam' : Team,
  'moveIndex' : bigint,
  'timestamp' : Timestamp,
  'index' : bigint,
  'drinks' : bigint,
}
export type EndState = { 'Draw' : null } |
  { 'Checkmate' : null } |
  { 'Timeout' : null } |
  { 'Stalemate' : null } |
  { 'InsufficientMaterial' : null };
export type Error = { 'FrontendOriginsNotConfigured' : null } |
  {
    'MixedSsoSources' : {
      'otherKeys' : Array<string>,
      'ssoKeys' : Array<string>,
    }
  } |
  { 'Stale' : { 'ageNs' : bigint } } |
  { 'MalformedCandid' : null } |
  { 'AmbiguousAttribute' : { 'field' : string, 'sources' : Array<string> } } |
  { 'NoAttributes' : null } |
  { 'UnknownNonce' : null } |
  { 'UntrustedSsoSource' : { 'domain' : string } } |
  { 'MissingField' : string } |
  { 'FrontendOriginMismatch' : { 'got' : string, 'expected' : Array<string> } };
export type EscrowError = { 'InsufficientAllowance' : null } |
  { 'NoApproval' : null } |
  { 'Unauthorized' : null } |
  { 'InvalidTier' : null } |
  { 'NoActiveGame' : null } |
  { 'TransferFailed' : string };
export interface ExerciseAssignment {
  'capturedPiece' : PieceType,
  'trigger' : [] | [TriggerType],
  'lostTeam' : Team,
  'reps' : bigint,
  'exercise' : ExerciseKind,
  'moveIndex' : bigint,
  'timestamp' : Timestamp,
  'index' : bigint,
}
export type ExerciseKind = { 'NinjaRoll' : null } |
  { 'PushUps' : null } |
  { 'Squats' : null } |
  { 'Cartwheel' : null } |
  { 'Crunches' : null };
export interface ExplosiveSquare { 'owner' : Team, 'square' : bigint }
export type FinalBoardState = Array<[] | [string]>;
export interface FinalizeReport {
  'lastFinalizedSunday' : Timestamp,
  'archived' : Array<Timestamp>,
}
export type GameOutcome = { 'draw' : null } |
  { 'black' : null } |
  { 'white' : null };
export type GamePhase = { 'Paused' : null } |
  { 'Draw' : null } |
  { 'Playing' : null } |
  { 'Celebration' : null };
export interface GameRecord {
  'finalMovePlayerOnTimeout' : [] | [string],
  'result' : [] | [GameResult__1],
  'moves' : Array<RecordedMove>,
  'active' : boolean,
  'concluded' : boolean,
  'openingName' : string,
  'rosters' : Array<TeamRoster>,
  'endState' : [] | [EndState],
  'spellWinName' : [] | [string],
  'playerList' : Array<PlayerListEntry>,
  'stalePlayerList' : Array<PlayerListEntry>,
  'finalBoard' : FinalBoardState,
}
export type GameResult = { 'Draw' : null } |
  { 'Black' : null } |
  { 'White' : null };
export type GameResult__1 = { 'Draw' : null } |
  { 'BlackWin' : null } |
  { 'WhiteWin' : null };
export interface GameSettingsSnapshot {
  'standardCount' : bigint,
  'ninetySecondCount' : bigint,
  'spellOnCount' : bigint,
  'startingPosition' : StartingPosition,
  'twoMinuteCount' : bigint,
  'randomCount' : bigint,
  'spellUse' : SpellUse,
  'oneMinuteCount' : bigint,
  'turnDuration' : TurnDuration,
  'spellOffCount' : bigint,
}
export interface GameStateSnapshot {
  'spellBoardState' : SpellBoardState,
  'celebrationSecondsLeft' : [] | [bigint],
  'spellUseEnabled' : boolean,
  'turn' : Team,
  'winner' : [] | [Team],
  'openingName' : [] | [string],
  'timerRemainingMs' : bigint,
  'players' : Array<PlayerInfo>,
  'spellWinName' : [] | [string],
  'openingMoveCount' : bigint,
  'board' : Array<[] | [Piece]>,
  'moveMaker' : [] | [PseudoPrincipal],
  'phase' : GamePhase,
  'turnDuration' : TurnDuration,
}
export interface InventoryItem {
  'id' : bigint,
  'spellName' : string,
  'gameNumber' : bigint,
}
export type KickResult = { 'ok' : null } |
  { 'err' : string };
export interface KickState { 'players' : Array<PlayerKickState> }
export type LegacyReason = { 'keysAbsent' : null } |
  { 'wrongType' : null } |
  { 'keysDisagree' : null } |
  { 'readFailed' : null };
export interface LoginResult {
  'principal' : PseudoPrincipal,
  'username' : string,
  'team' : Team,
  'gameState' : GameStateSnapshot,
}
export type MagicCategory = { 'Hex' : null } |
  { 'Elemental' : null } |
  { 'Necromancy' : null } |
  { 'Conjuring' : null };
export interface MintAttempt {
  'id' : bigint,
  'attemptedAt' : Timestamp,
  'recipientRole' : RecipientRole,
  'recipientTeam' : Team,
  'outcome' : MintOutcome,
  'recipientUsername' : string,
  'gameNumber' : bigint,
  'recipientWalletAddress' : string,
}
export interface MintAttemptGroup {
  'attempts' : Array<MintAttempt>,
  'gameNumber' : bigint,
}
export interface MintMetadata {
  'moveCount' : bigint,
  'concludedAt' : Timestamp,
  'gameResult' : GameResult__1,
  'endState' : EndState,
  'spellName' : string,
  'finalBoardState' : FinalBoardState,
  'recipientRole' : RecipientRole,
  'recipientTeam' : Team,
  'recipientUsername' : string,
  'gameNumber' : bigint,
  'spellId' : bigint,
  'recipientWalletAddress' : string,
}
export type MintOutcome = { 'skipped' : string } |
  { 'failed' : string } |
  { 'succeeded' : { 'tokenId' : bigint } };
export interface MintStatusEntry {
  'username' : string,
  'team' : Team,
  'walletAddress' : [] | [string],
  'outcome' : [] | [MintOutcome],
}
export type MoveResult = { 'ok' : GameStateSnapshot } |
  { 'err' : string };
export interface MyPrize {
  'rank' : bigint,
  'deadline' : Timestamp,
  'sunday' : Timestamp,
  'amountE8s' : bigint,
}
export interface MyWins { 'rank' : bigint, 'wins' : bigint }
export interface NextGameSettings {
  'startingPosition' : StartingPosition,
  'spellUse' : SpellUse,
  'turnDuration' : TurnDuration,
}
export type OpponentBoardImage = { 'Shiny' : null } |
  { 'Hairy' : null } |
  { 'Veiny' : null };
export interface PastWinnerRow {
  'runnerUpName' : [] | [string],
  'runnerUpWins' : [] | [bigint],
  'winnerName' : [] | [string],
  'winnerWins' : [] | [bigint],
  'sunday' : Timestamp,
}
export interface PbppInformationEntry {
  'content' : string,
  'timestamp' : Timestamp,
}
export interface Piece {
  'pieceType' : PieceType,
  'color' : Team,
  'summoned' : boolean,
}
export type PieceType = { 'Bishop' : null } |
  { 'King' : null } |
  { 'Pawn' : null } |
  { 'Rook' : null } |
  { 'Paladin' : null } |
  { 'Knight' : null } |
  { 'Queen' : null };
export interface PlaceBetArgs {
  'username' : string,
  'player' : Principal,
  'wallet_address' : string,
  'pot_tier' : bigint,
  'anonymous' : boolean,
  'amount_e8s' : bigint,
  'outcome' : GameOutcome,
}
export type PlaceBetResult = { 'ok' : bigint } |
  { 'err' : EscrowError };
export interface PlayerInfo {
  'principal' : PseudoPrincipal,
  'username' : string,
  'team' : Team,
  'walletSource' : WalletSource,
  'walletAddress' : [] | [string],
  'isMoveMaker' : boolean,
  'isFresh' : boolean,
  'isBot' : boolean,
  'isInactive' : boolean,
}
export interface PlayerKickState {
  'principal' : PseudoPrincipal,
  'kickCount' : bigint,
  'kickedBy' : Array<string>,
}
export interface PlayerListEntry {
  'principal' : PseudoPrincipal,
  'username' : string,
  'listPosition' : bigint,
  'team' : Team,
  'walletAddress' : [] | [string],
}
export interface PlayerSlain {
  'principal' : PseudoPrincipal,
  'slain' : Array<bigint>,
}
export type Pot = { 'One' : null } |
  { 'Ten' : null } |
  { 'Hundred' : null } |
  { 'Thousand' : null };
export type Prediction = { 'Draw' : null } |
  { 'Black' : null } |
  { 'White' : null };
export type PrizeBalancesResult = { 'ok' : PrizeCanisterBalances } |
  { 'err' : string };
export interface PrizeCanisterBalances { 'icpE8s' : bigint, 'cycles' : bigint }
export interface PrizePool { 'poolE8s' : bigint, 'firstPrizeE8s' : bigint }
export interface PrizePreview {
  'poolRequiredE8s' : bigint,
  'rankPrizesE8s' : Array<bigint>,
  'prizesTotalE8s' : bigint,
  'feesTotalE8s' : bigint,
  'firstPrizeE8s' : bigint,
}
export interface PrizePreviewResult {
  'preview' : PrizePreview,
  'warnings' : Array<PrizeWarning>,
  'rejections' : Array<PrizeRejection>,
}
export type PrizeRejection = { 'rank10RoundsToZero' : null } |
  { 'poolTooSmallForFees' : null } |
  { 'aboveMaximumPool' : null };
export type PrizeWarning = { 'lowRanksBelowFee' : null };
export type PseudoPrincipal = string;
export interface QuestProgress {
  'realmsDone' : Array<bigint>,
  'unlockedStages' : Array<string>,
  'updatedAt' : bigint,
  'sectionReached' : Array<[bigint, bigint]>,
  'perks' : Array<string>,
}
export interface RealBet {
  'username' : string,
  'block_index' : bigint,
  'placed_at' : bigint,
  'player' : Principal,
  'wallet_address' : string,
  'pot_tier' : bigint,
  'anonymous' : boolean,
  'amount_e8s' : bigint,
  'game_id' : string,
  'outcome' : GameOutcome,
}
export interface RealBetRecord {
  'id' : bigint,
  'bet' : RealBet,
  'timestamp' : Timestamp,
}
export type RecipientRole = { 'Drawer' : null } |
  { 'Winner' : null };
export interface RecordedMove {
  'capturedPiece' : [] | [PieceType],
  'username' : string,
  'notation' : string,
  'team' : Team,
  'isCastling' : boolean,
  'toSquare' : bigint,
  'promotion' : [] | [PieceType],
  'fromSquare' : bigint,
  'timestamp' : Timestamp,
  'index' : bigint,
  'gaveCheck' : boolean,
  'isEnPassant' : boolean,
}
export interface ReportOutcomeArgs {
  'result' : GameOutcome,
  'end_time' : bigint,
  'game_id' : string,
}
export type ReportOutcomeResult = { 'ok' : null } |
  { 'err' : EscrowError };
export interface ResignState {
  'resignedTeam' : string,
  'voters' : Array<string>,
  'whiteNeeded' : bigint,
  'blackNeeded' : bigint,
  'whiteVotes' : bigint,
  'blackVotes' : bigint,
}
export interface Result { 'hasMore' : boolean, 'rows' : Array<Array<Cell>> }
export interface ResultRecord {
  'id' : bigint,
  'result' : GameResult,
  'timestamp' : Timestamp,
}
export type Result__1 = { 'ok' : null } |
  { 'err' : Error };
export interface SettlementRecord {
  'id' : bigint,
  'timestamp' : Timestamp,
  'settlement' : SettlementResult,
}
export interface SettlementResult {
  'game_id' : string,
  'outcome' : GameOutcome,
  'settled_at' : bigint,
}
export interface ShieldResolutionSnapshot {
  'whiteShield' : bigint,
  'blackShield' : bigint,
  'lastBurnAndPlay' : [] | [BurnAndPlayResult],
}
export interface ShieldState { 'whiteShield' : bigint, 'blackShield' : bigint }
export interface SpeedBoard {
  'stages' : Array<[bigint, Array<SpeedEntry>]>,
  'mine' : Array<[string, bigint]>,
  'levels' : Array<[string, Array<SpeedEntry>]>,
}
export interface SpeedEntry { 'ms' : bigint, 'name' : string }
export interface SpellBoardState {
  'blockedSquareOwners' : Array<BlockedSquare>,
  'blackBallsColour' : [] | [BallsColourFamily],
  'explosiveSquares' : Array<ExplosiveSquare>,
  'whiteBallsColour' : [] | [BallsColourFamily],
  'blockedSquares' : Array<bigint>,
  'blackOpponentImage' : [] | [OpponentBoardImage],
  'whiteOpponentImage' : [] | [OpponentBoardImage],
}
export interface SpellBoardView {
  'blockedSquareOwners' : Array<BlockedSquare>,
  'spellUseEnabled' : boolean,
  'blackBallsColour' : [] | [BallsColourFamily],
  'explosiveSquares' : Array<ExplosiveSquare>,
  'whiteBallsColour' : [] | [BallsColourFamily],
  'blockedSquares' : Array<bigint>,
  'blackOpponentImage' : [] | [OpponentBoardImage],
  'whiteOpponentImage' : [] | [OpponentBoardImage],
}
export type SpellCastOutcome = { 'noSquare' : null } |
  { 'noEffect' : null } |
  { 'noKnight' : null } |
  { 'noBishop' : null } |
  { 'prevented' : null } |
  { 'succeeded' : null };
export type SpellCategory = { 'Balls' : null } |
  { 'Block' : null } |
  { 'Major' : null } |
  { 'Minor' : null };
export type SpellComplexity = { 'Easy' : null } |
  { 'Complex' : null } |
  { 'Moderate' : null };
export interface SpellEntry {
  'id' : bigint,
  'complexity' : SpellComplexity,
  'nftEligible' : boolean,
  'meaning' : string,
  'name' : string,
  'magicCategory' : [] | [MagicCategory],
  'level' : [] | [SpellLevel],
  'spell' : string,
  'category' : SpellCategory,
  'dropChance' : bigint,
}
export type SpellKind = { 'Balls' : null } |
  { 'Major' : null } |
  { 'Minor' : null } |
  { 'SubaoVe' : null };
export type SpellLevel = { 'OP' : null } |
  { 'Skilled' : null } |
  { 'Advanced' : null } |
  { 'Basic' : null } |
  { 'Mastery' : null };
export interface SpellResolution {
  'attacker' : Team,
  'shieldBefore' : bigint,
  'shieldAfter' : bigint,
  'firesOnBoard' : boolean,
  'spellValue' : bigint,
  'outcome' : SpellResolutionOutcome,
  'defender' : Team,
}
export type SpellResolutionOutcome = { 'fired' : null } |
  { 'cancelled' : null } |
  { 'legacy' : null };
export interface SpellTable {
  'major' : Array<SpellEntry>,
  'minor' : Array<SpellEntry>,
  'balls' : Array<SpellEntry>,
  'block' : [] | [SpellEntry],
}
export type SpellUse = { 'On' : null } |
  { 'Off' : null };
export type SpenderPrincipal = string;
export interface StartGameArgs { 'start_time' : bigint, 'game_id' : string }
export type StartGameResult = { 'ok' : null } |
  { 'err' : EscrowError };
export type StartingPosition = { 'Standard' : null } |
  { 'Random' : null };
export interface StoryRow {
  'deleted' : boolean,
  'text' : string,
  'hasVotedKeep' : boolean,
  'hasVotedDelete' : boolean,
  'index' : bigint,
  'keepCount' : bigint,
  'deleteCount' : bigint,
}
export interface SundayAllocationStatus {
  'allocated' : boolean,
  'sunday' : Timestamp,
  'poolE8s' : [] | [bigint],
}
export type Team = { 'Black' : null } |
  { 'White' : null };
export interface TeamRoster {
  'members' : Array<PlayerListEntry>,
  'count' : bigint,
  'team' : Team,
}
export interface TeamWindow {
  'minorMajorSpells' : Array<BurnedSpell>,
  'subaoVeSpells' : Array<BurnedSpell>,
}
export type Timestamp = bigint;
export type TriggerType = { 'Capture' : null } |
  { 'EnPassant' : null } |
  { 'Castling' : null } |
  { 'Check' : null };
export type TurnDuration = { 'TwoMinutes' : null } |
  { 'NinetySeconds' : null } |
  { 'OneMinute' : null };
export type UserRole = { 'admin' : null } |
  { 'user' : null } |
  { 'guest' : null };
export type Value = { 'int' : bigint } |
  { 'nat' : bigint } |
  { 'float' : number } |
  { 'bool' : boolean } |
  { 'null' : null } |
  { 'text' : string };
export interface Vote {
  'startingPosition' : StartingPosition,
  'spellUse' : SpellUse,
  'turnDuration' : TurnDuration,
}
export interface VoteTally {
  'standardCount' : bigint,
  'ninetySecondCount' : bigint,
  'spellOnCount' : bigint,
  'twoMinuteCount' : bigint,
  'randomCount' : bigint,
  'oneMinuteCount' : bigint,
  'spellOffCount' : bigint,
  'winning' : NextGameSettings,
}
export type WalletSource = { 'typed' : null } |
  { 'none' : null } |
  { 'oisy' : null };
export interface WinCreditPreviewPlayer {
  'username' : string,
  'team' : Team,
  'isBound' : boolean,
  'secondsSinceLastPing' : bigint,
  'pingFresh' : boolean,
}
export interface WinnerRankingRow {
  'displayName' : string,
  'isMe' : boolean,
  'rank' : bigint,
  'wins' : bigint,
}
export interface _SERVICE {
  '_initialize_access_control' : ActorMethod<[], undefined>,
  '_internet_identity_sign_in_finish' : ActorMethod<[], Result__1>,
  '_internet_identity_sign_in_start' : ActorMethod<[], Uint8Array | number[]>,
  'adminBackfillCompetition' : ActorMethod<
    [BackfillEntry, Principal],
    undefined
  >,
  'adminBackfillPrizeAllocation' : ActorMethod<
    [Timestamp, bigint],
    AllocationResult
  >,
  'adminFinalizeCompetitions' : ActorMethod<[], FinalizeReport>,
  'appendPbppInformation' : ActorMethod<[string], PbppInformationEntry>,
  'appendStorySection' : ActorMethod<[string], undefined>,
  'assignCallerUserRole' : ActorMethod<[Principal, UserRole], undefined>,
  'attemptMove' : ActorMethod<
    [PseudoPrincipal, bigint, bigint, [] | [PieceType]],
    MoveResult
  >,
  'burnAndPlay' : ActorMethod<
    [PseudoPrincipal, BurnAndPlayRequest],
    BurnAndPlayResult2
  >,
  'burnAndPlayFromSpells' : ActorMethod<
    [PseudoPrincipal, bigint],
    BurnAndPlayResult2
  >,
  'burnNft' : ActorMethod<[bigint], BurnOutcome>,
  'burnNfts' : ActorMethod<[Array<bigint>], Array<BurnOutcome>>,
  'castKickVote' : ActorMethod<[PseudoPrincipal, PseudoPrincipal], KickResult>,
  'castResignVote' : ActorMethod<[PseudoPrincipal], string>,
  'castVote' : ActorMethod<
    [PseudoPrincipal, Vote],
    { 'ok' : null } |
      { 'err' : string }
  >,
  'checkAllowance' : ActorMethod<[Principal], Allowance>,
  'claimPrize' : ActorMethod<[Timestamp, bigint, Principal], ClaimResult>,
  'claimStoryAuthorship' : ActorMethod<[], Principal>,
  'clearNftMintAttempts' : ActorMethod<[], undefined>,
  'clearPrizeAllocation' : ActorMethod<[Timestamp], AllocationResult>,
  'concludeByInsufficientMaterial' : ActorMethod<[Timestamp], undefined>,
  'concludeByResignation' : ActorMethod<[Team, Timestamp], undefined>,
  'concludeBySpellCheck' : ActorMethod<[Team, string, Timestamp], undefined>,
  'createDrinkingAssignment' : ActorMethod<
    [PieceType, Team, bigint],
    DrinkingAssignment
  >,
  'createEnPassantDrinkingAssignment' : ActorMethod<
    [Team, bigint],
    DrinkingAssignment
  >,
  'createEnPassantExerciseAssignments' : ActorMethod<
    [Team, bigint],
    Array<ExerciseAssignment>
  >,
  'createExerciseAssignment' : ActorMethod<
    [PieceType, Team, bigint],
    ExerciseAssignment
  >,
  'execute' : ActorMethod<[string], Result>,
  'fillStoryGap' : ActorMethod<[bigint, string], undefined>,
  'finishSpeedLevel' : ActorMethod<[string], [] | [bigint]>,
  'fireApproval' : ActorMethod<[PseudoPrincipal], ApprovalResult>,
  'getAdminAllocatedCompetitionDates' : ActorMethod<
    [],
    Array<AdminCompetitionDate>
  >,
  'getAdminCompetitionDetail' : ActorMethod<
    [Timestamp],
    AdminCompetitionDetail
  >,
  'getAdminPrizeClaims' : ActorMethod<[], AdminPrizeOverview__1>,
  'getAdminPrizeOverview' : ActorMethod<[], AdminPrizeOverview>,
  'getApiDoc' : ActorMethod<[], string>,
  'getApprovalState' : ActorMethod<[PseudoPrincipal], ApprovalStateResult>,
  'getArchivedPrizePool' : ActorMethod<[Timestamp], [] | [ArchivedPrizePool]>,
  'getBets' : ActorMethod<[], Array<BetRecord>>,
  'getBoardFrames' : ActorMethod<[], BoardFrameList>,
  'getBotChoiceState' : ActorMethod<[], BotChoiceState>,
  'getBurnState' : ActorMethod<[], BurnStateSnapshot>,
  'getCallerUserRole' : ActorMethod<[], UserRole>,
  'getClaimStatus' : ActorMethod<[Timestamp], ClaimStatus>,
  'getCompFinalizeState' : ActorMethod<[], CompFinalizeState>,
  'getCompetitionBoost' : ActorMethod<[], boolean>,
  'getCurrentPrizePool' : ActorMethod<[], PrizePool>,
  'getDiseasedPieces' : ActorMethod<[], Array<DiseasedPiece>>,
  'getDrinkingAssignments' : ActorMethod<[], Array<DrinkingAssignment>>,
  'getExerciseAssignments' : ActorMethod<[], Array<ExerciseAssignment>>,
  'getFearStatus' : ActorMethod<[], { 'black' : bigint, 'white' : bigint }>,
  'getFirstPrizeForSunday' : ActorMethod<[Timestamp], [] | [bigint]>,
  'getGameNumber' : ActorMethod<[], bigint>,
  'getGameRecord' : ActorMethod<[], GameRecord>,
  'getGameSettingsSnapshot' : ActorMethod<[], GameSettingsSnapshot>,
  'getGameState' : ActorMethod<[PseudoPrincipal], GameStateSnapshot>,
  'getKickState' : ActorMethod<[], KickState>,
  'getMintAttemptsByGame' : ActorMethod<[], Array<MintAttemptGroup>>,
  'getMintStatusForPlayer' : ActorMethod<[string], [] | [MintOutcome]>,
  'getMintStatusesForGame' : ActorMethod<[], Array<MintStatusEntry>>,
  'getMyPrize' : ActorMethod<[], [] | [MyPrize]>,
  'getMyQuestProgress' : ActorMethod<[], QuestProgress>,
  'getMySpeedRunName' : ActorMethod<[], [] | [string]>,
  'getMySpells' : ActorMethod<[PseudoPrincipal], Array<InventoryItem>>,
  'getMyWins' : ActorMethod<[], MyWins>,
  'getNextGameSettings' : ActorMethod<[], NextGameSettings>,
  'getNftMetadata' : ActorMethod<[bigint], [] | [MintMetadata]>,
  'getNftMetadataBatch' : ActorMethod<
    [Array<bigint>],
    Array<[] | [MintMetadata]>
  >,
  'getNftsForOwner' : ActorMethod<[string], Array<bigint>>,
  'getPastWinners' : ActorMethod<[], Array<PastWinnerRow>>,
  'getPbppInformation' : ActorMethod<[], Array<PbppInformationEntry>>,
  'getPlayerSlain' : ActorMethod<[], Array<PlayerSlain>>,
  'getPrizeCanisterBalances' : ActorMethod<[], PrizeBalancesResult>,
  'getRealBets' : ActorMethod<[], Array<RealBetRecord>>,
  'getResignState' : ActorMethod<[], ResignState>,
  'getResults' : ActorMethod<[], Array<ResultRecord>>,
  'getRewardDestination' : ActorMethod<[PseudoPrincipal], DestinationInfo>,
  'getSettlements' : ActorMethod<[], Array<SettlementRecord>>,
  'getShieldResolutionSnapshot' : ActorMethod<[], ShieldResolutionSnapshot>,
  'getShieldState' : ActorMethod<[], ShieldState>,
  'getSpeedBoard' : ActorMethod<[], SpeedBoard>,
  'getSpellBoardState' : ActorMethod<[], SpellBoardView>,
  'getSpellNameForGame' : ActorMethod<[bigint, string], [] | [string]>,
  'getSpellTable' : ActorMethod<[], SpellTable>,
  'getSprites' : ActorMethod<[], Array<[string, string]>>,
  'getStoryAuthor' : ActorMethod<[], [] | [Principal]>,
  'getStorySections' : ActorMethod<[], Array<StoryRow>>,
  'getSundayCompStandings' : ActorMethod<[bigint], Array<CompStandingRow>>,
  'getSundayCompStatus' : ActorMethod<[], CompStatus>,
  'getUpcomingAllocationStatuses' : ActorMethod<
    [],
    Array<SundayAllocationStatus>
  >,
  'getVoteTally' : ActorMethod<[], VoteTally>,
  'getWinCreditPreview' : ActorMethod<
    [],
    {
      'players' : Array<WinCreditPreviewPlayer>,
      'celebrationWinner' : [] | [Team],
      'phase' : GamePhase,
      'competitionLive' : boolean,
      'gameNumber' : bigint,
    }
  >,
  'getWinnerRanking' : ActorMethod<[bigint], Array<WinnerRankingRow>>,
  'heartbeat' : ActorMethod<
    [PseudoPrincipal],
    { 'ok' : null } |
      { 'err' : string }
  >,
  'isCallerAdmin' : ActorMethod<[], boolean>,
  'isInsufficientMaterialForSquares' : ActorMethod<
    [Array<[bigint, PieceType, Team]>],
    boolean
  >,
  'kickBot' : ActorMethod<[PseudoPrincipal], string>,
  'login' : ActorMethod<
    [PseudoPrincipal, string, [] | [string], WalletSource],
    LoginResult
  >,
  'loginRanked' : ActorMethod<
    [string, string, [] | [string], WalletSource],
    LoginResult
  >,
  'logout' : ActorMethod<[PseudoPrincipal], undefined>,
  'mintGameNfts' : ActorMethod<[], undefined>,
  'placeBet' : ActorMethod<[PlaceBetArgs], PlaceBetResult>,
  'pressStoryDelete' : ActorMethod<[bigint], undefined>,
  'pressStoryKeep' : ActorMethod<[bigint], undefined>,
  'previewPrizeAllocation' : ActorMethod<[bigint], PrizePreviewResult>,
  'recordBurn' : ActorMethod<[PseudoPrincipal, BurnRequest], BurnResult>,
  'recordConsentError' : ActorMethod<[PseudoPrincipal, string], undefined>,
  'recordGameResult' : ActorMethod<[GameResult], ResultRecord>,
  'removeMyQuestPerks' : ActorMethod<[Array<string>], QuestProgress>,
  'reportOutcome' : ActorMethod<[ReportOutcomeArgs], ReportOutcomeResult>,
  'requestNewGame' : ActorMethod<
    [PseudoPrincipal],
    { 'ok' : null } |
      { 'err' : string }
  >,
  'runMaintenance' : ActorMethod<[Timestamp], undefined>,
  'saveMyQuestProgress' : ActorMethod<[QuestProgress], QuestProgress>,
  'savePrizeAllocation' : ActorMethod<[Timestamp, bigint], AllocationResult>,
  'schema' : ActorMethod<[], string>,
  'seedStorySections' : ActorMethod<[Array<string>], bigint>,
  'setApprovalGranted' : ActorMethod<
    [PseudoPrincipal, boolean],
    ApprovalStateResult
  >,
  'setCompetitionBoost' : ActorMethod<[boolean], undefined>,
  'setJalcaPrincipal' : ActorMethod<[Principal], undefined>,
  'setPbppCanisterPrincipal' : ActorMethod<[Principal], undefined>,
  'setPrizeCanisterPrincipal' : ActorMethod<[Principal], undefined>,
  'setRewardDestination' : ActorMethod<[PseudoPrincipal, boolean], undefined>,
  'setSpeedRunName' : ActorMethod<[string], boolean>,
  'setSprite' : ActorMethod<[PseudoPrincipal, string], undefined>,
  'startGame' : ActorMethod<[StartGameArgs], StartGameResult>,
  'startSpeedLevel' : ActorMethod<[string], boolean>,
  'startVsBot' : ActorMethod<[PseudoPrincipal, bigint, bigint], string>,
  'submitBet' : ActorMethod<
    [Pot, Prediction, PseudoPrincipal, string, boolean],
    BetRecord
  >,
  'updateWalletAddress' : ActorMethod<
    [PseudoPrincipal, [] | [string], WalletSource],
    undefined
  >,
  'waitForHuman' : ActorMethod<[PseudoPrincipal], string>,
  'withdrawKickVote' : ActorMethod<
    [PseudoPrincipal, PseudoPrincipal],
    KickResult
  >,
  'withdrawResignVote' : ActorMethod<[PseudoPrincipal], string>,
  'writeStory' : ActorMethod<[string], undefined>,
}
export declare const idlFactory: IDL.InterfaceFactory;
export declare const init: (args: { IDL: typeof IDL }) => IDL.Type[];
