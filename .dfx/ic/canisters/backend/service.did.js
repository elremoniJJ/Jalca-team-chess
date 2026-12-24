export const idlFactory = ({ IDL }) => {
  const Error = IDL.Variant({
    'FrontendOriginsNotConfigured' : IDL.Null,
    'MixedSsoSources' : IDL.Record({
      'otherKeys' : IDL.Vec(IDL.Text),
      'ssoKeys' : IDL.Vec(IDL.Text),
    }),
    'Stale' : IDL.Record({ 'ageNs' : IDL.Nat }),
    'MalformedCandid' : IDL.Null,
    'AmbiguousAttribute' : IDL.Record({
      'field' : IDL.Text,
      'sources' : IDL.Vec(IDL.Text),
    }),
    'NoAttributes' : IDL.Null,
    'UnknownNonce' : IDL.Null,
    'UntrustedSsoSource' : IDL.Record({ 'domain' : IDL.Text }),
    'MissingField' : IDL.Text,
    'FrontendOriginMismatch' : IDL.Record({
      'got' : IDL.Text,
      'expected' : IDL.Vec(IDL.Text),
    }),
  });
  const Result__1 = IDL.Variant({ 'ok' : IDL.Null, 'err' : Error });
  const Timestamp = IDL.Int;
  const BackfillEntry = IDL.Record({
    'runnerUpName' : IDL.Opt(IDL.Text),
    'runnerUpWins' : IDL.Opt(IDL.Nat),
    'winnerName' : IDL.Text,
    'winnerWins' : IDL.Nat,
    'sunday' : Timestamp,
  });
  const SundayAllocationStatus = IDL.Record({
    'allocated' : IDL.Bool,
    'sunday' : Timestamp,
    'poolE8s' : IDL.Opt(IDL.Nat),
  });
  const PrizeRejection = IDL.Variant({
    'rank10RoundsToZero' : IDL.Null,
    'poolTooSmallForFees' : IDL.Null,
    'aboveMaximumPool' : IDL.Null,
  });
  const AllocationResult = IDL.Variant({
    'ok' : SundayAllocationStatus,
    'rejected' : IDL.Vec(PrizeRejection),
  });
  const FinalizeReport = IDL.Record({
    'lastFinalizedSunday' : Timestamp,
    'archived' : IDL.Vec(Timestamp),
  });
  const PbppInformationEntry = IDL.Record({
    'content' : IDL.Text,
    'timestamp' : Timestamp,
  });
  const UserRole = IDL.Variant({
    'admin' : IDL.Null,
    'user' : IDL.Null,
    'guest' : IDL.Null,
  });
  const PseudoPrincipal = IDL.Text;
  const PieceType = IDL.Variant({
    'Bishop' : IDL.Null,
    'King' : IDL.Null,
    'Pawn' : IDL.Null,
    'Rook' : IDL.Null,
    'Paladin' : IDL.Null,
    'Knight' : IDL.Null,
    'Queen' : IDL.Null,
  });
  const Team = IDL.Variant({ 'Black' : IDL.Null, 'White' : IDL.Null });
  const BlockedSquare = IDL.Record({ 'owner' : Team, 'square' : IDL.Nat });
  const BallsColourFamily = IDL.Variant({
    'Sandy' : IDL.Null,
    'Cloudy' : IDL.Null,
    'Grassy' : IDL.Null,
    'Fiery' : IDL.Null,
    'Wooden' : IDL.Null,
  });
  const ExplosiveSquare = IDL.Record({ 'owner' : Team, 'square' : IDL.Nat });
  const OpponentBoardImage = IDL.Variant({
    'Shiny' : IDL.Null,
    'Hairy' : IDL.Null,
    'Veiny' : IDL.Null,
  });
  const SpellBoardState = IDL.Record({
    'blockedSquareOwners' : IDL.Vec(BlockedSquare),
    'blackBallsColour' : IDL.Opt(BallsColourFamily),
    'explosiveSquares' : IDL.Vec(ExplosiveSquare),
    'whiteBallsColour' : IDL.Opt(BallsColourFamily),
    'blockedSquares' : IDL.Vec(IDL.Nat),
    'blackOpponentImage' : IDL.Opt(OpponentBoardImage),
    'whiteOpponentImage' : IDL.Opt(OpponentBoardImage),
  });
  const WalletSource = IDL.Variant({
    'typed' : IDL.Null,
    'none' : IDL.Null,
    'oisy' : IDL.Null,
  });
  const PlayerInfo = IDL.Record({
    'principal' : PseudoPrincipal,
    'username' : IDL.Text,
    'team' : Team,
    'walletSource' : WalletSource,
    'walletAddress' : IDL.Opt(IDL.Text),
    'isMoveMaker' : IDL.Bool,
    'isFresh' : IDL.Bool,
    'isBot' : IDL.Bool,
    'isInactive' : IDL.Bool,
  });
  const Piece = IDL.Record({
    'pieceType' : PieceType,
    'color' : Team,
    'summoned' : IDL.Bool,
  });
  const GamePhase = IDL.Variant({
    'Paused' : IDL.Null,
    'Draw' : IDL.Null,
    'Playing' : IDL.Null,
    'Celebration' : IDL.Null,
  });
  const TurnDuration = IDL.Variant({
    'TwoMinutes' : IDL.Null,
    'NinetySeconds' : IDL.Null,
    'OneMinute' : IDL.Null,
  });
  const GameStateSnapshot = IDL.Record({
    'spellBoardState' : SpellBoardState,
    'celebrationSecondsLeft' : IDL.Opt(IDL.Nat),
    'spellUseEnabled' : IDL.Bool,
    'turn' : Team,
    'winner' : IDL.Opt(Team),
    'openingName' : IDL.Opt(IDL.Text),
    'timerRemainingMs' : IDL.Nat,
    'players' : IDL.Vec(PlayerInfo),
    'spellWinName' : IDL.Opt(IDL.Text),
    'openingMoveCount' : IDL.Nat,
    'board' : IDL.Vec(IDL.Opt(Piece)),
    'moveMaker' : IDL.Opt(PseudoPrincipal),
    'phase' : GamePhase,
    'turnDuration' : TurnDuration,
  });
  const MoveResult = IDL.Variant({
    'ok' : GameStateSnapshot,
    'err' : IDL.Text,
  });
  const SpellKind = IDL.Variant({
    'Balls' : IDL.Null,
    'Major' : IDL.Null,
    'Minor' : IDL.Null,
    'SubaoVe' : IDL.Null,
  });
  const BurnAndPlayRequest = IDL.Record({
    'tokenId' : IDL.Nat,
    'kind' : SpellKind,
    'spellName' : IDL.Text,
    'gameNumber' : IDL.Opt(IDL.Nat),
  });
  const SpellCastOutcome = IDL.Variant({
    'noSquare' : IDL.Null,
    'noEffect' : IDL.Null,
    'noKnight' : IDL.Null,
    'noBishop' : IDL.Null,
    'prevented' : IDL.Null,
    'succeeded' : IDL.Null,
  });
  const SpellResolutionOutcome = IDL.Variant({
    'fired' : IDL.Null,
    'cancelled' : IDL.Null,
    'legacy' : IDL.Null,
  });
  const SpellResolution = IDL.Record({
    'attacker' : Team,
    'shieldBefore' : IDL.Nat,
    'shieldAfter' : IDL.Nat,
    'firesOnBoard' : IDL.Bool,
    'spellValue' : IDL.Nat,
    'outcome' : SpellResolutionOutcome,
    'defender' : Team,
  });
  const LegacyReason = IDL.Variant({
    'keysAbsent' : IDL.Null,
    'wrongType' : IDL.Null,
    'keysDisagree' : IDL.Null,
    'readFailed' : IDL.Null,
  });
  const BurnAndPlayResult = IDL.Record({
    'appliedColour' : IDL.Opt(BallsColourFamily),
    'castOutcome' : IDL.Opt(SpellCastOutcome),
    'tokenId' : IDL.Nat,
    'kind' : SpellKind,
    'team' : Team,
    'resolution' : IDL.Opt(SpellResolution),
    'removedSquares' : IDL.Vec(IDL.Nat),
    'spellCheckWin' : IDL.Opt(Team),
    'insufficientMaterial' : IDL.Bool,
    'appliedOpponentImage' : IDL.Opt(OpponentBoardImage),
    'spellName' : IDL.Text,
    'legacyReason' : IDL.Opt(LegacyReason),
    'gameNumber' : IDL.Opt(IDL.Nat),
    'transformedSquares' : IDL.Vec(IDL.Nat),
  });
  const ShieldState = IDL.Record({
    'whiteShield' : IDL.Nat,
    'blackShield' : IDL.Nat,
  });
  const BurnAndPlayResult2 = IDL.Variant({
    'ok' : IDL.Record({
      'burn' : BurnAndPlayResult,
      'shieldState' : ShieldState,
    }),
    'err' : IDL.Text,
  });
  const BurnOutcome = IDL.Variant({
    'failed' : IDL.Text,
    'burnedWithSpell' : IDL.Record({
      'spellName' : IDL.Text,
      'gameNumber' : IDL.Nat,
    }),
    'burnedLegacy' : LegacyReason,
  });
  const KickResult = IDL.Variant({ 'ok' : IDL.Null, 'err' : IDL.Text });
  const StartingPosition = IDL.Variant({
    'Standard' : IDL.Null,
    'Random' : IDL.Null,
  });
  const SpellUse = IDL.Variant({ 'On' : IDL.Null, 'Off' : IDL.Null });
  const Vote = IDL.Record({
    'startingPosition' : StartingPosition,
    'spellUse' : SpellUse,
    'turnDuration' : TurnDuration,
  });
  const Allowance = IDL.Record({
    'allowance' : IDL.Nat,
    'expires_at' : IDL.Opt(IDL.Nat64),
  });
  const ClaimState = IDL.Variant({
    'paid' : IDL.Null,
    'claimable' : IDL.Null,
    'paying' : IDL.Null,
  });
  const ClaimResult = IDL.Record({
    'state' : ClaimState,
    'blockIndex' : IDL.Opt(IDL.Nat),
    'message' : IDL.Opt(IDL.Text),
    'amountE8s' : IDL.Nat,
  });
  const TriggerType = IDL.Variant({
    'Capture' : IDL.Null,
    'EnPassant' : IDL.Null,
    'Castling' : IDL.Null,
    'Check' : IDL.Null,
  });
  const DrinkingAssignment = IDL.Record({
    'capturedPiece' : PieceType,
    'trigger' : IDL.Opt(TriggerType),
    'lostTeam' : Team,
    'moveIndex' : IDL.Nat,
    'timestamp' : Timestamp,
    'index' : IDL.Nat,
    'drinks' : IDL.Nat,
  });
  const ExerciseKind = IDL.Variant({
    'NinjaRoll' : IDL.Null,
    'PushUps' : IDL.Null,
    'Squats' : IDL.Null,
    'Cartwheel' : IDL.Null,
    'Crunches' : IDL.Null,
  });
  const ExerciseAssignment = IDL.Record({
    'capturedPiece' : PieceType,
    'trigger' : IDL.Opt(TriggerType),
    'lostTeam' : Team,
    'reps' : IDL.Nat,
    'exercise' : ExerciseKind,
    'moveIndex' : IDL.Nat,
    'timestamp' : Timestamp,
    'index' : IDL.Nat,
  });
  const Value = IDL.Variant({
    'int' : IDL.Int,
    'nat' : IDL.Nat,
    'float' : IDL.Float64,
    'bool' : IDL.Bool,
    'null' : IDL.Null,
    'text' : IDL.Text,
  });
  const Cell = IDL.Record({ 'value' : Value, 'name' : IDL.Text });
  const Result = IDL.Record({
    'hasMore' : IDL.Bool,
    'rows' : IDL.Vec(IDL.Vec(Cell)),
  });
  const CollectionPrincipal = IDL.Text;
  const SpenderPrincipal = IDL.Text;
  const ApprovalState = IDL.Record({
    'grantedAt' : Timestamp,
    'collection' : CollectionPrincipal,
    'player' : PseudoPrincipal,
    'granted' : IDL.Bool,
    'lastConsentError' : IDL.Opt(IDL.Text),
    'spender' : SpenderPrincipal,
  });
  const ApprovalResult = IDL.Variant({
    'ok' : ApprovalState,
    'err' : IDL.Text,
    'consentError' : IDL.Text,
  });
  const AdminCompetitionDate = IDL.Record({
    'sunday' : Timestamp,
    'poolE8s' : IDL.Nat,
  });
  const AdminPrizeEntry = IDL.Record({
    'rank' : IDL.Nat,
    'recipient' : IDL.Opt(IDL.Principal),
    'blockIndex' : IDL.Opt(IDL.Nat),
    'amountE8s' : IDL.Nat,
  });
  const AdminCompetitionDetail = IDL.Record({
    'runnerUpName' : IDL.Opt(IDL.Text),
    'runnerUpWins' : IDL.Opt(IDL.Nat),
    'paid' : IDL.Vec(AdminPrizeEntry),
    'unclaimed' : IDL.Vec(AdminPrizeEntry),
    'winnerName' : IDL.Opt(IDL.Text),
    'winnerWins' : IDL.Opt(IDL.Nat),
    'sunday' : Timestamp,
    'poolE8s' : IDL.Nat,
    'paying' : IDL.Vec(AdminPrizeEntry),
    'firstPrizeE8s' : IDL.Nat,
  });
  const AdminPrizeRow = IDL.Record({
    'paid' : IDL.Vec(AdminPrizeEntry),
    'unclaimed' : IDL.Vec(AdminPrizeEntry),
    'competition' : Timestamp,
    'paying' : IDL.Vec(AdminPrizeEntry),
  });
  const AdminPrizeOverview__1 = IDL.Record({ 'rows' : IDL.Vec(AdminPrizeRow) });
  const PrizePool = IDL.Record({
    'poolE8s' : IDL.Nat,
    'firstPrizeE8s' : IDL.Nat,
  });
  const AdminPrizeOverview = IDL.Record({
    'pool' : PrizePool,
    'archivedCompetitionCount' : IDL.Nat,
  });
  const ApprovalStateResult = IDL.Variant({
    'ok' : ApprovalState,
    'err' : IDL.Text,
  });
  const ArchivedPrizePool = IDL.Record({
    'sunday' : Timestamp,
    'poolE8s' : IDL.Nat,
    'firstPrizeE8s' : IDL.Nat,
  });
  const Pot = IDL.Variant({
    'One' : IDL.Null,
    'Ten' : IDL.Null,
    'Hundred' : IDL.Null,
    'Thousand' : IDL.Null,
  });
  const Prediction = IDL.Variant({
    'Draw' : IDL.Null,
    'Black' : IDL.Null,
    'White' : IDL.Null,
  });
  const BetSubmission = IDL.Record({
    'pot' : Pot,
    'displayUsername' : IDL.Text,
    'prediction' : Prediction,
    'anonymous' : IDL.Bool,
    'playerPrincipal' : PseudoPrincipal,
  });
  const BetRecord = IDL.Record({
    'id' : IDL.Nat,
    'bet' : BetSubmission,
    'timestamp' : Timestamp,
  });
  const BoardFrame = IDL.Record({
    'kind' : IDL.Text,
    'summoned' : IDL.Vec(IDL.Nat),
    'toSquare' : IDL.Int,
    'fromSquare' : IDL.Int,
    'caption' : IDL.Text,
    'board' : IDL.Text,
  });
  const BoardFrameList = IDL.Record({
    'generation' : IDL.Nat,
    'frames' : IDL.Vec(BoardFrame),
  });
  const BotSetting = IDL.Record({ 'tier' : IDL.Nat, 'persona' : IDL.Nat });
  const BotChoiceState = IDL.Record({
    'canChoose' : IDL.Bool,
    'botName' : IDL.Text,
    'chosen' : IDL.Opt(BotSetting),
  });
  const BurnedSpellCategory = IDL.Variant({
    'Balls' : IDL.Null,
    'Major' : IDL.Null,
    'Minor' : IDL.Null,
    'SubaoVe' : IDL.Null,
  });
  const BurnedSpell = IDL.Record({
    'team' : Team,
    'category' : BurnedSpellCategory,
    'spellName' : IDL.Text,
    'outcome' : SpellCastOutcome,
    'gameNumber' : IDL.Nat,
  });
  const TeamWindow = IDL.Record({
    'minorMajorSpells' : IDL.Vec(BurnedSpell),
    'subaoVeSpells' : IDL.Vec(BurnedSpell),
  });
  const BurnStateSnapshot = IDL.Record({
    'burnOccurredThisTurn' : IDL.Bool,
    'whiteWindow' : TeamWindow,
    'blackWindow' : TeamWindow,
    'burnedByTeam' : IDL.Opt(Team),
  });
  const ClaimStatus = IDL.Variant({
    'expired' : IDL.Null,
    'claimable' : IDL.Null,
  });
  const CompFinalizeState = IDL.Record({
    'liveEntryCount' : IDL.Nat,
    'lastFinalizedSunday' : Timestamp,
    'nextStart' : Timestamp,
    'isLive' : IDL.Bool,
    'currentStart' : Timestamp,
    'nextOrder' : IDL.Nat,
  });
  const DiseasedPiece = IDL.Record({
    'square' : IDL.Nat,
    'spreads' : IDL.Bool,
    'turnsLeft' : IDL.Nat,
  });
  const GameResult__1 = IDL.Variant({
    'Draw' : IDL.Null,
    'BlackWin' : IDL.Null,
    'WhiteWin' : IDL.Null,
  });
  const RecordedMove = IDL.Record({
    'capturedPiece' : IDL.Opt(PieceType),
    'username' : IDL.Text,
    'notation' : IDL.Text,
    'team' : Team,
    'isCastling' : IDL.Bool,
    'toSquare' : IDL.Nat,
    'promotion' : IDL.Opt(PieceType),
    'fromSquare' : IDL.Nat,
    'timestamp' : Timestamp,
    'index' : IDL.Nat,
    'gaveCheck' : IDL.Bool,
    'isEnPassant' : IDL.Bool,
  });
  const PlayerListEntry = IDL.Record({
    'principal' : PseudoPrincipal,
    'username' : IDL.Text,
    'listPosition' : IDL.Nat,
    'team' : Team,
    'walletAddress' : IDL.Opt(IDL.Text),
  });
  const TeamRoster = IDL.Record({
    'members' : IDL.Vec(PlayerListEntry),
    'count' : IDL.Nat,
    'team' : Team,
  });
  const EndState = IDL.Variant({
    'Draw' : IDL.Null,
    'Checkmate' : IDL.Null,
    'Timeout' : IDL.Null,
    'Stalemate' : IDL.Null,
    'InsufficientMaterial' : IDL.Null,
  });
  const FinalBoardState = IDL.Vec(IDL.Opt(IDL.Text));
  const GameRecord = IDL.Record({
    'finalMovePlayerOnTimeout' : IDL.Opt(IDL.Text),
    'result' : IDL.Opt(GameResult__1),
    'moves' : IDL.Vec(RecordedMove),
    'active' : IDL.Bool,
    'concluded' : IDL.Bool,
    'openingName' : IDL.Text,
    'rosters' : IDL.Vec(TeamRoster),
    'endState' : IDL.Opt(EndState),
    'spellWinName' : IDL.Opt(IDL.Text),
    'playerList' : IDL.Vec(PlayerListEntry),
    'stalePlayerList' : IDL.Vec(PlayerListEntry),
    'finalBoard' : FinalBoardState,
  });
  const GameSettingsSnapshot = IDL.Record({
    'standardCount' : IDL.Nat,
    'ninetySecondCount' : IDL.Nat,
    'spellOnCount' : IDL.Nat,
    'startingPosition' : StartingPosition,
    'twoMinuteCount' : IDL.Nat,
    'randomCount' : IDL.Nat,
    'spellUse' : SpellUse,
    'oneMinuteCount' : IDL.Nat,
    'turnDuration' : TurnDuration,
    'spellOffCount' : IDL.Nat,
  });
  const PlayerKickState = IDL.Record({
    'principal' : PseudoPrincipal,
    'kickCount' : IDL.Nat,
    'kickedBy' : IDL.Vec(IDL.Text),
  });
  const KickState = IDL.Record({ 'players' : IDL.Vec(PlayerKickState) });
  const RecipientRole = IDL.Variant({
    'Drawer' : IDL.Null,
    'Winner' : IDL.Null,
  });
  const MintOutcome = IDL.Variant({
    'skipped' : IDL.Text,
    'failed' : IDL.Text,
    'succeeded' : IDL.Record({ 'tokenId' : IDL.Nat }),
  });
  const MintAttempt = IDL.Record({
    'id' : IDL.Nat,
    'attemptedAt' : Timestamp,
    'recipientRole' : RecipientRole,
    'recipientTeam' : Team,
    'outcome' : MintOutcome,
    'recipientUsername' : IDL.Text,
    'gameNumber' : IDL.Nat,
    'recipientWalletAddress' : IDL.Text,
  });
  const MintAttemptGroup = IDL.Record({
    'attempts' : IDL.Vec(MintAttempt),
    'gameNumber' : IDL.Nat,
  });
  const MintStatusEntry = IDL.Record({
    'username' : IDL.Text,
    'team' : Team,
    'walletAddress' : IDL.Opt(IDL.Text),
    'outcome' : IDL.Opt(MintOutcome),
  });
  const MyPrize = IDL.Record({
    'rank' : IDL.Nat,
    'deadline' : Timestamp,
    'sunday' : Timestamp,
    'amountE8s' : IDL.Nat,
  });
  const QuestProgress = IDL.Record({
    'realmsDone' : IDL.Vec(IDL.Nat),
    'unlockedStages' : IDL.Vec(IDL.Text),
    'updatedAt' : IDL.Int,
    'sectionReached' : IDL.Vec(IDL.Tuple(IDL.Nat, IDL.Nat)),
    'perks' : IDL.Vec(IDL.Text),
  });
  const InventoryItem = IDL.Record({
    'id' : IDL.Nat,
    'spellName' : IDL.Text,
    'gameNumber' : IDL.Nat,
  });
  const MyWins = IDL.Record({ 'rank' : IDL.Nat, 'wins' : IDL.Nat });
  const NextGameSettings = IDL.Record({
    'startingPosition' : StartingPosition,
    'spellUse' : SpellUse,
    'turnDuration' : TurnDuration,
  });
  const MintMetadata = IDL.Record({
    'moveCount' : IDL.Nat,
    'concludedAt' : Timestamp,
    'gameResult' : GameResult__1,
    'endState' : EndState,
    'spellName' : IDL.Text,
    'finalBoardState' : FinalBoardState,
    'recipientRole' : RecipientRole,
    'recipientTeam' : Team,
    'recipientUsername' : IDL.Text,
    'gameNumber' : IDL.Nat,
    'spellId' : IDL.Nat,
    'recipientWalletAddress' : IDL.Text,
  });
  const PastWinnerRow = IDL.Record({
    'runnerUpName' : IDL.Opt(IDL.Text),
    'runnerUpWins' : IDL.Opt(IDL.Nat),
    'winnerName' : IDL.Opt(IDL.Text),
    'winnerWins' : IDL.Opt(IDL.Nat),
    'sunday' : Timestamp,
  });
  const PlayerSlain = IDL.Record({
    'principal' : PseudoPrincipal,
    'slain' : IDL.Vec(IDL.Nat),
  });
  const PrizeCanisterBalances = IDL.Record({
    'icpE8s' : IDL.Nat,
    'cycles' : IDL.Nat,
  });
  const PrizeBalancesResult = IDL.Variant({
    'ok' : PrizeCanisterBalances,
    'err' : IDL.Text,
  });
  const GameOutcome = IDL.Variant({
    'draw' : IDL.Null,
    'black' : IDL.Null,
    'white' : IDL.Null,
  });
  const RealBet = IDL.Record({
    'username' : IDL.Text,
    'block_index' : IDL.Nat,
    'placed_at' : IDL.Nat,
    'player' : IDL.Principal,
    'wallet_address' : IDL.Text,
    'pot_tier' : IDL.Nat,
    'anonymous' : IDL.Bool,
    'amount_e8s' : IDL.Nat,
    'game_id' : IDL.Text,
    'outcome' : GameOutcome,
  });
  const RealBetRecord = IDL.Record({
    'id' : IDL.Nat,
    'bet' : RealBet,
    'timestamp' : Timestamp,
  });
  const ResignState = IDL.Record({
    'resignedTeam' : IDL.Text,
    'voters' : IDL.Vec(IDL.Text),
    'whiteNeeded' : IDL.Nat,
    'blackNeeded' : IDL.Nat,
    'whiteVotes' : IDL.Nat,
    'blackVotes' : IDL.Nat,
  });
  const GameResult = IDL.Variant({
    'Draw' : IDL.Null,
    'Black' : IDL.Null,
    'White' : IDL.Null,
  });
  const ResultRecord = IDL.Record({
    'id' : IDL.Nat,
    'result' : GameResult,
    'timestamp' : Timestamp,
  });
  const DestinationInfo = IDL.Record({
    'bound' : IDL.Bool,
    'chosen' : IDL.Opt(IDL.Bool),
  });
  const SettlementResult = IDL.Record({
    'game_id' : IDL.Text,
    'outcome' : GameOutcome,
    'settled_at' : IDL.Nat,
  });
  const SettlementRecord = IDL.Record({
    'id' : IDL.Nat,
    'timestamp' : Timestamp,
    'settlement' : SettlementResult,
  });
  const ShieldResolutionSnapshot = IDL.Record({
    'whiteShield' : IDL.Nat,
    'blackShield' : IDL.Nat,
    'lastBurnAndPlay' : IDL.Opt(BurnAndPlayResult),
  });
  const SpeedEntry = IDL.Record({ 'ms' : IDL.Nat, 'name' : IDL.Text });
  const SpeedBoard = IDL.Record({
    'stages' : IDL.Vec(IDL.Tuple(IDL.Nat, IDL.Vec(SpeedEntry))),
    'mine' : IDL.Vec(IDL.Tuple(IDL.Text, IDL.Nat)),
    'levels' : IDL.Vec(IDL.Tuple(IDL.Text, IDL.Vec(SpeedEntry))),
  });
  const SpellBoardView = IDL.Record({
    'blockedSquareOwners' : IDL.Vec(BlockedSquare),
    'spellUseEnabled' : IDL.Bool,
    'blackBallsColour' : IDL.Opt(BallsColourFamily),
    'explosiveSquares' : IDL.Vec(ExplosiveSquare),
    'whiteBallsColour' : IDL.Opt(BallsColourFamily),
    'blockedSquares' : IDL.Vec(IDL.Nat),
    'blackOpponentImage' : IDL.Opt(OpponentBoardImage),
    'whiteOpponentImage' : IDL.Opt(OpponentBoardImage),
  });
  const SpellComplexity = IDL.Variant({
    'Easy' : IDL.Null,
    'Complex' : IDL.Null,
    'Moderate' : IDL.Null,
  });
  const MagicCategory = IDL.Variant({
    'Hex' : IDL.Null,
    'Elemental' : IDL.Null,
    'Necromancy' : IDL.Null,
    'Conjuring' : IDL.Null,
  });
  const SpellLevel = IDL.Variant({
    'OP' : IDL.Null,
    'Skilled' : IDL.Null,
    'Advanced' : IDL.Null,
    'Basic' : IDL.Null,
    'Mastery' : IDL.Null,
  });
  const SpellCategory = IDL.Variant({
    'Balls' : IDL.Null,
    'Block' : IDL.Null,
    'Major' : IDL.Null,
    'Minor' : IDL.Null,
  });
  const SpellEntry = IDL.Record({
    'id' : IDL.Nat,
    'complexity' : SpellComplexity,
    'nftEligible' : IDL.Bool,
    'meaning' : IDL.Text,
    'name' : IDL.Text,
    'magicCategory' : IDL.Opt(MagicCategory),
    'level' : IDL.Opt(SpellLevel),
    'spell' : IDL.Text,
    'category' : SpellCategory,
    'dropChance' : IDL.Nat,
  });
  const SpellTable = IDL.Record({
    'major' : IDL.Vec(SpellEntry),
    'minor' : IDL.Vec(SpellEntry),
    'balls' : IDL.Vec(SpellEntry),
    'block' : IDL.Opt(SpellEntry),
  });
  const StoryRow = IDL.Record({
    'deleted' : IDL.Bool,
    'text' : IDL.Text,
    'hasVotedKeep' : IDL.Bool,
    'hasVotedDelete' : IDL.Bool,
    'index' : IDL.Nat,
    'keepCount' : IDL.Nat,
    'deleteCount' : IDL.Nat,
  });
  const CompStandingRow = IDL.Record({
    'displayName' : IDL.Text,
    'isMe' : IDL.Bool,
    'rank' : IDL.Nat,
    'wins' : IDL.Nat,
  });
  const CompStatus = IDL.Record({
    'secondsRemaining' : IDL.Nat,
    'live' : IDL.Bool,
    'sunday' : Timestamp,
  });
  const VoteTally = IDL.Record({
    'standardCount' : IDL.Nat,
    'ninetySecondCount' : IDL.Nat,
    'spellOnCount' : IDL.Nat,
    'twoMinuteCount' : IDL.Nat,
    'randomCount' : IDL.Nat,
    'oneMinuteCount' : IDL.Nat,
    'spellOffCount' : IDL.Nat,
    'winning' : NextGameSettings,
  });
  const WinCreditPreviewPlayer = IDL.Record({
    'username' : IDL.Text,
    'team' : Team,
    'isBound' : IDL.Bool,
    'secondsSinceLastPing' : IDL.Nat,
    'pingFresh' : IDL.Bool,
  });
  const WinnerRankingRow = IDL.Record({
    'displayName' : IDL.Text,
    'isMe' : IDL.Bool,
    'rank' : IDL.Nat,
    'wins' : IDL.Nat,
  });
  const LoginResult = IDL.Record({
    'principal' : PseudoPrincipal,
    'username' : IDL.Text,
    'team' : Team,
    'gameState' : GameStateSnapshot,
  });
  const PlaceBetArgs = IDL.Record({
    'username' : IDL.Text,
    'player' : IDL.Principal,
    'wallet_address' : IDL.Text,
    'pot_tier' : IDL.Nat,
    'anonymous' : IDL.Bool,
    'amount_e8s' : IDL.Nat,
    'outcome' : GameOutcome,
  });
  const EscrowError = IDL.Variant({
    'InsufficientAllowance' : IDL.Null,
    'NoApproval' : IDL.Null,
    'Unauthorized' : IDL.Null,
    'InvalidTier' : IDL.Null,
    'NoActiveGame' : IDL.Null,
    'TransferFailed' : IDL.Text,
  });
  const PlaceBetResult = IDL.Variant({ 'ok' : IDL.Nat, 'err' : EscrowError });
  const PrizePreview = IDL.Record({
    'poolRequiredE8s' : IDL.Nat,
    'rankPrizesE8s' : IDL.Vec(IDL.Nat),
    'prizesTotalE8s' : IDL.Nat,
    'feesTotalE8s' : IDL.Nat,
    'firstPrizeE8s' : IDL.Nat,
  });
  const PrizeWarning = IDL.Variant({ 'lowRanksBelowFee' : IDL.Null });
  const PrizePreviewResult = IDL.Record({
    'preview' : PrizePreview,
    'warnings' : IDL.Vec(PrizeWarning),
    'rejections' : IDL.Vec(PrizeRejection),
  });
  const BurnRequest = IDL.Record({
    'category' : BurnedSpellCategory,
    'spellName' : IDL.Text,
    'gameNumber' : IDL.Nat,
  });
  const BurnResult = IDL.Variant({
    'ok' : BurnStateSnapshot,
    'err' : IDL.Text,
  });
  const ReportOutcomeArgs = IDL.Record({
    'result' : GameOutcome,
    'end_time' : IDL.Nat,
    'game_id' : IDL.Text,
  });
  const ReportOutcomeResult = IDL.Variant({
    'ok' : IDL.Null,
    'err' : EscrowError,
  });
  const StartGameArgs = IDL.Record({
    'start_time' : IDL.Nat,
    'game_id' : IDL.Text,
  });
  const StartGameResult = IDL.Variant({ 'ok' : IDL.Null, 'err' : EscrowError });
  return IDL.Service({
    '_initialize_access_control' : IDL.Func([], [], []),
    '_internet_identity_sign_in_finish' : IDL.Func([], [Result__1], []),
    '_internet_identity_sign_in_start' : IDL.Func([], [IDL.Vec(IDL.Nat8)], []),
    'adminBackfillCompetition' : IDL.Func(
        [BackfillEntry, IDL.Principal],
        [],
        [],
      ),
    'adminBackfillPrizeAllocation' : IDL.Func(
        [Timestamp, IDL.Nat],
        [AllocationResult],
        [],
      ),
    'adminFinalizeCompetitions' : IDL.Func([], [FinalizeReport], []),
    'appendPbppInformation' : IDL.Func([IDL.Text], [PbppInformationEntry], []),
    'appendStorySection' : IDL.Func([IDL.Text], [], []),
    'assignCallerUserRole' : IDL.Func([IDL.Principal, UserRole], [], []),
    'attemptMove' : IDL.Func(
        [PseudoPrincipal, IDL.Nat, IDL.Nat, IDL.Opt(PieceType)],
        [MoveResult],
        [],
      ),
    'burnAndPlay' : IDL.Func(
        [PseudoPrincipal, BurnAndPlayRequest],
        [BurnAndPlayResult2],
        [],
      ),
    'burnAndPlayFromSpells' : IDL.Func(
        [PseudoPrincipal, IDL.Nat],
        [BurnAndPlayResult2],
        [],
      ),
    'burnNft' : IDL.Func([IDL.Nat], [BurnOutcome], []),
    'burnNfts' : IDL.Func([IDL.Vec(IDL.Nat)], [IDL.Vec(BurnOutcome)], []),
    'castKickVote' : IDL.Func(
        [PseudoPrincipal, PseudoPrincipal],
        [KickResult],
        [],
      ),
    'castResignVote' : IDL.Func([PseudoPrincipal], [IDL.Text], []),
    'castVote' : IDL.Func(
        [PseudoPrincipal, Vote],
        [IDL.Variant({ 'ok' : IDL.Null, 'err' : IDL.Text })],
        [],
      ),
    'checkAllowance' : IDL.Func([IDL.Principal], [Allowance], []),
    'claimPrize' : IDL.Func(
        [Timestamp, IDL.Nat, IDL.Principal],
        [ClaimResult],
        [],
      ),
    'claimStoryAuthorship' : IDL.Func([], [IDL.Principal], []),
    'clearNftMintAttempts' : IDL.Func([], [], []),
    'clearPrizeAllocation' : IDL.Func([Timestamp], [AllocationResult], []),
    'concludeByInsufficientMaterial' : IDL.Func([Timestamp], [], []),
    'concludeByResignation' : IDL.Func([Team, Timestamp], [], []),
    'concludeBySpellCheck' : IDL.Func([Team, IDL.Text, Timestamp], [], []),
    'createDrinkingAssignment' : IDL.Func(
        [PieceType, Team, IDL.Nat],
        [DrinkingAssignment],
        [],
      ),
    'createEnPassantDrinkingAssignment' : IDL.Func(
        [Team, IDL.Nat],
        [DrinkingAssignment],
        [],
      ),
    'createEnPassantExerciseAssignments' : IDL.Func(
        [Team, IDL.Nat],
        [IDL.Vec(ExerciseAssignment)],
        [],
      ),
    'createExerciseAssignment' : IDL.Func(
        [PieceType, Team, IDL.Nat],
        [ExerciseAssignment],
        [],
      ),
    'execute' : IDL.Func([IDL.Text], [Result], ['query']),
    'fillStoryGap' : IDL.Func([IDL.Nat, IDL.Text], [], []),
    'finishSpeedLevel' : IDL.Func([IDL.Text], [IDL.Opt(IDL.Nat)], []),
    'fireApproval' : IDL.Func([PseudoPrincipal], [ApprovalResult], []),
    'getAdminAllocatedCompetitionDates' : IDL.Func(
        [],
        [IDL.Vec(AdminCompetitionDate)],
        [],
      ),
    'getAdminCompetitionDetail' : IDL.Func(
        [Timestamp],
        [AdminCompetitionDetail],
        [],
      ),
    'getAdminPrizeClaims' : IDL.Func([], [AdminPrizeOverview__1], []),
    'getAdminPrizeOverview' : IDL.Func([], [AdminPrizeOverview], []),
    'getApiDoc' : IDL.Func([], [IDL.Text], ['query']),
    'getApprovalState' : IDL.Func(
        [PseudoPrincipal],
        [ApprovalStateResult],
        ['query'],
      ),
    'getArchivedPrizePool' : IDL.Func(
        [Timestamp],
        [IDL.Opt(ArchivedPrizePool)],
        ['query'],
      ),
    'getBets' : IDL.Func([], [IDL.Vec(BetRecord)], ['query']),
    'getBoardFrames' : IDL.Func([], [BoardFrameList], ['query']),
    'getBotChoiceState' : IDL.Func([], [BotChoiceState], ['query']),
    'getBurnState' : IDL.Func([], [BurnStateSnapshot], ['query']),
    'getCallerUserRole' : IDL.Func([], [UserRole], ['query']),
    'getClaimStatus' : IDL.Func([Timestamp], [ClaimStatus], ['query']),
    'getCompFinalizeState' : IDL.Func([], [CompFinalizeState], ['query']),
    'getCompetitionBoost' : IDL.Func([], [IDL.Bool], ['query']),
    'getCurrentPrizePool' : IDL.Func([], [PrizePool], ['query']),
    'getDiseasedPieces' : IDL.Func([], [IDL.Vec(DiseasedPiece)], ['query']),
    'getDrinkingAssignments' : IDL.Func(
        [],
        [IDL.Vec(DrinkingAssignment)],
        ['query'],
      ),
    'getExerciseAssignments' : IDL.Func(
        [],
        [IDL.Vec(ExerciseAssignment)],
        ['query'],
      ),
    'getFearStatus' : IDL.Func(
        [],
        [IDL.Record({ 'black' : IDL.Nat, 'white' : IDL.Nat })],
        ['query'],
      ),
    'getFirstPrizeForSunday' : IDL.Func(
        [Timestamp],
        [IDL.Opt(IDL.Nat)],
        ['query'],
      ),
    'getGameNumber' : IDL.Func([], [IDL.Nat], ['query']),
    'getGameRecord' : IDL.Func([], [GameRecord], ['query']),
    'getGameSettingsSnapshot' : IDL.Func([], [GameSettingsSnapshot], ['query']),
    'getGameState' : IDL.Func(
        [PseudoPrincipal],
        [GameStateSnapshot],
        ['query'],
      ),
    'getKickState' : IDL.Func([], [KickState], ['query']),
    'getMintAttemptsByGame' : IDL.Func(
        [],
        [IDL.Vec(MintAttemptGroup)],
        ['query'],
      ),
    'getMintStatusForPlayer' : IDL.Func(
        [IDL.Text],
        [IDL.Opt(MintOutcome)],
        ['query'],
      ),
    'getMintStatusesForGame' : IDL.Func(
        [],
        [IDL.Vec(MintStatusEntry)],
        ['query'],
      ),
    'getMyPrize' : IDL.Func([], [IDL.Opt(MyPrize)], []),
    'getMyQuestProgress' : IDL.Func([], [QuestProgress], ['query']),
    'getMySpeedRunName' : IDL.Func([], [IDL.Opt(IDL.Text)], ['query']),
    'getMySpells' : IDL.Func(
        [PseudoPrincipal],
        [IDL.Vec(InventoryItem)],
        ['query'],
      ),
    'getMyWins' : IDL.Func([], [MyWins], ['query']),
    'getNextGameSettings' : IDL.Func([], [NextGameSettings], ['query']),
    'getNftMetadata' : IDL.Func([IDL.Nat], [IDL.Opt(MintMetadata)], ['query']),
    'getNftMetadataBatch' : IDL.Func(
        [IDL.Vec(IDL.Nat)],
        [IDL.Vec(IDL.Opt(MintMetadata))],
        ['query'],
      ),
    'getNftsForOwner' : IDL.Func([IDL.Text], [IDL.Vec(IDL.Nat)], []),
    'getPastWinners' : IDL.Func([], [IDL.Vec(PastWinnerRow)], []),
    'getPbppInformation' : IDL.Func([], [IDL.Vec(PbppInformationEntry)], []),
    'getPlayerSlain' : IDL.Func([], [IDL.Vec(PlayerSlain)], ['query']),
    'getPrizeCanisterBalances' : IDL.Func([], [PrizeBalancesResult], []),
    'getRealBets' : IDL.Func([], [IDL.Vec(RealBetRecord)], ['query']),
    'getResignState' : IDL.Func([], [ResignState], ['query']),
    'getResults' : IDL.Func([], [IDL.Vec(ResultRecord)], ['query']),
    'getRewardDestination' : IDL.Func(
        [PseudoPrincipal],
        [DestinationInfo],
        ['query'],
      ),
    'getSettlements' : IDL.Func([], [IDL.Vec(SettlementRecord)], ['query']),
    'getShieldResolutionSnapshot' : IDL.Func(
        [],
        [ShieldResolutionSnapshot],
        ['query'],
      ),
    'getShieldState' : IDL.Func([], [ShieldState], ['query']),
    'getSpeedBoard' : IDL.Func([], [SpeedBoard], ['query']),
    'getSpellBoardState' : IDL.Func([], [SpellBoardView], ['query']),
    'getSpellNameForGame' : IDL.Func(
        [IDL.Nat, IDL.Text],
        [IDL.Opt(IDL.Text)],
        ['query'],
      ),
    'getSpellTable' : IDL.Func([], [SpellTable], ['query']),
    'getSprites' : IDL.Func(
        [],
        [IDL.Vec(IDL.Tuple(IDL.Text, IDL.Text))],
        ['query'],
      ),
    'getStoryAuthor' : IDL.Func([], [IDL.Opt(IDL.Principal)], ['query']),
    'getStorySections' : IDL.Func([], [IDL.Vec(StoryRow)], ['query']),
    'getSundayCompStandings' : IDL.Func(
        [IDL.Nat],
        [IDL.Vec(CompStandingRow)],
        [],
      ),
    'getSundayCompStatus' : IDL.Func([], [CompStatus], ['query']),
    'getUpcomingAllocationStatuses' : IDL.Func(
        [],
        [IDL.Vec(SundayAllocationStatus)],
        [],
      ),
    'getVoteTally' : IDL.Func([], [VoteTally], ['query']),
    'getWinCreditPreview' : IDL.Func(
        [],
        [
          IDL.Record({
            'players' : IDL.Vec(WinCreditPreviewPlayer),
            'celebrationWinner' : IDL.Opt(Team),
            'phase' : GamePhase,
            'competitionLive' : IDL.Bool,
            'gameNumber' : IDL.Nat,
          }),
        ],
        ['query'],
      ),
    'getWinnerRanking' : IDL.Func(
        [IDL.Nat],
        [IDL.Vec(WinnerRankingRow)],
        ['query'],
      ),
    'heartbeat' : IDL.Func(
        [PseudoPrincipal],
        [IDL.Variant({ 'ok' : IDL.Null, 'err' : IDL.Text })],
        [],
      ),
    'isCallerAdmin' : IDL.Func([], [IDL.Bool], ['query']),
    'isInsufficientMaterialForSquares' : IDL.Func(
        [IDL.Vec(IDL.Tuple(IDL.Nat, PieceType, Team))],
        [IDL.Bool],
        ['query'],
      ),
    'kickBot' : IDL.Func([PseudoPrincipal], [IDL.Text], []),
    'login' : IDL.Func(
        [PseudoPrincipal, IDL.Text, IDL.Opt(IDL.Text), WalletSource],
        [LoginResult],
        [],
      ),
    'loginRanked' : IDL.Func(
        [IDL.Text, IDL.Text, IDL.Opt(IDL.Text), WalletSource],
        [LoginResult],
        [],
      ),
    'logout' : IDL.Func([PseudoPrincipal], [], []),
    'mintGameNfts' : IDL.Func([], [], []),
    'placeBet' : IDL.Func([PlaceBetArgs], [PlaceBetResult], []),
    'pressStoryDelete' : IDL.Func([IDL.Nat], [], []),
    'pressStoryKeep' : IDL.Func([IDL.Nat], [], []),
    'previewPrizeAllocation' : IDL.Func([IDL.Nat], [PrizePreviewResult], []),
    'recordBurn' : IDL.Func([PseudoPrincipal, BurnRequest], [BurnResult], []),
    'recordConsentError' : IDL.Func([PseudoPrincipal, IDL.Text], [], []),
    'recordGameResult' : IDL.Func([GameResult], [ResultRecord], []),
    'removeMyQuestPerks' : IDL.Func([IDL.Vec(IDL.Text)], [QuestProgress], []),
    'reportOutcome' : IDL.Func([ReportOutcomeArgs], [ReportOutcomeResult], []),
    'requestNewGame' : IDL.Func(
        [PseudoPrincipal],
        [IDL.Variant({ 'ok' : IDL.Null, 'err' : IDL.Text })],
        [],
      ),
    'runMaintenance' : IDL.Func([Timestamp], [], []),
    'saveMyQuestProgress' : IDL.Func([QuestProgress], [QuestProgress], []),
    'savePrizeAllocation' : IDL.Func(
        [Timestamp, IDL.Nat],
        [AllocationResult],
        [],
      ),
    'schema' : IDL.Func([], [IDL.Text], ['query']),
    'seedStorySections' : IDL.Func([IDL.Vec(IDL.Text)], [IDL.Nat], []),
    'setApprovalGranted' : IDL.Func(
        [PseudoPrincipal, IDL.Bool],
        [ApprovalStateResult],
        [],
      ),
    'setCompetitionBoost' : IDL.Func([IDL.Bool], [], []),
    'setJalcaPrincipal' : IDL.Func([IDL.Principal], [], []),
    'setPbppCanisterPrincipal' : IDL.Func([IDL.Principal], [], []),
    'setPrizeCanisterPrincipal' : IDL.Func([IDL.Principal], [], []),
    'setRewardDestination' : IDL.Func([PseudoPrincipal, IDL.Bool], [], []),
    'setSpeedRunName' : IDL.Func([IDL.Text], [IDL.Bool], []),
    'setSprite' : IDL.Func([PseudoPrincipal, IDL.Text], [], []),
    'startGame' : IDL.Func([StartGameArgs], [StartGameResult], []),
    'startSpeedLevel' : IDL.Func([IDL.Text], [IDL.Bool], []),
    'startVsBot' : IDL.Func(
        [PseudoPrincipal, IDL.Nat, IDL.Nat],
        [IDL.Text],
        [],
      ),
    'submitBet' : IDL.Func(
        [Pot, Prediction, PseudoPrincipal, IDL.Text, IDL.Bool],
        [BetRecord],
        [],
      ),
    'updateWalletAddress' : IDL.Func(
        [PseudoPrincipal, IDL.Opt(IDL.Text), WalletSource],
        [],
        [],
      ),
    'waitForHuman' : IDL.Func([PseudoPrincipal], [IDL.Text], []),
    'withdrawKickVote' : IDL.Func(
        [PseudoPrincipal, PseudoPrincipal],
        [KickResult],
        [],
      ),
    'withdrawResignVote' : IDL.Func([PseudoPrincipal], [IDL.Text], []),
    'writeStory' : IDL.Func([IDL.Text], [], []),
  });
};
export const init = ({ IDL }) => { return []; };
