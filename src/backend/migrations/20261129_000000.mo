import Map "mo:core/Map";
import Array "mo:core/Array";
import VarArray "mo:core/VarArray";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Adds the Paladin piece and its three spell-failure outcomes.
  //
  // `PieceType` gains `#Paladin` (a knight+bishop piece created by the
  // Paladin spell). It is stored in the board (`gameState`), in the recorded
  // moves (`recorder`) and in the captured-piece fields of `exerciseStore`
  // and `drinkingStore`.
  //
  // `SpellCastOutcome` gains `#noKnight`, `#noBishop` and `#noSquare` (the
  // Paladin cast failed). It is stored in `burnStore` (burned-spell windows)
  // and in `shieldResolutionStore` (the last burn-and-play result).
  //
  // Mutable stored fields cannot be widened implicitly, so each affected
  // store is rebuilt with every old value mapped to the identical new case.
  // No data is changed, dropped or reinterpreted. Every other actor field
  // carries through untouched.
  //
  // `OldActor` is the NewActor of 20261119_000000.mo (the deployed version).

  type Team = { #White; #Black };
  type PieceTypeOld = { #Pawn; #Rook; #Knight; #Bishop; #Queen; #King };
  type PieceType = { #Pawn; #Rook; #Knight; #Bishop; #Queen; #King; #Paladin };

  type PieceOld = { pieceType : PieceTypeOld; color : Team; summoned : Bool };
  type Piece = { pieceType : PieceType; color : Team; summoned : Bool };

  type GamePhase = { #Playing; #Celebration; #Draw; #Paused };
  type PseudoPrincipal = Text;
  type Timestamp = Int;

  type TriggerType = { #Capture; #EnPassant; #Castling; #Check };
  type WalletSource = { #none; #typed; #oisy };

  // Player (unchanged by this migration).
  type Player = {
    principal : PseudoPrincipal;
    var username : Text;
    var team : Team;
    var lastPing : Timestamp;
    var isMoveMaker : Bool;
    var walletAddress : ?Text;
    var walletSource : WalletSource;
    var isFresh : Bool;
    var isInactive : Bool;
    var isBot : Bool;
    var turnsThisGame : Nat;
  };

  type PlayerStore = { var items : [var Player] };

  type ExplosiveSquare = {
    square : Nat;
    owner : Team;
  };

  type BlockedSquare = {
    square : Nat;
    owner : Team;
  };

  type BallsColourFamily = {
    #Sandy;
    #Cloudy;
    #Grassy;
    #Fiery;
    #Wooden;
  };

  type OpponentBoardImage = {
    #Hairy;
    #Veiny;
    #Shiny;
  };

  type LegacyReason = {
    #readFailed;
    #keysAbsent;
    #wrongType;
    #keysDisagree;
  };

  type SpellBoardState = {
    blockedSquares : [Nat];
    blockedSquareOwners : [BlockedSquare];
    explosiveSquares : [ExplosiveSquare];
    whiteBallsColour : ?BallsColourFamily;
    blackBallsColour : ?BallsColourFamily;
    whiteOpponentImage : ?OpponentBoardImage;
    blackOpponentImage : ?OpponentBoardImage;
  };

  type StartingPosition = { #Standard; #Random };
  type SpellUse = { #On; #Off };
  type TurnDuration = { #TwoMinutes; #NinetySeconds; #OneMinute };

  type GameStateOld = {
    var board : [?PieceOld];
    var currentTurn : Team;
    var turnStartTime : Timestamp;
    var turnTimeLimitMs : Nat;
    var moveMakerPrincipal : ?PseudoPrincipal;
    var gamePhase : GamePhase;
    var celebrationEndTime : ?Timestamp;
    var winner : ?Team;
    var openingName : ?Text;
    var spellWinName : ?Text;
    var gameNumber : Nat;
    var spellUseEnabled : Bool;
    var spellBoardState : SpellBoardState;
    var turnDuration : TurnDuration;
  };

  type GameState = {
    var board : [?Piece];
    var currentTurn : Team;
    var turnStartTime : Timestamp;
    var turnTimeLimitMs : Nat;
    var moveMakerPrincipal : ?PseudoPrincipal;
    var gamePhase : GamePhase;
    var celebrationEndTime : ?Timestamp;
    var winner : ?Team;
    var openingName : ?Text;
    var spellWinName : ?Text;
    var gameNumber : Nat;
    var spellUseEnabled : Bool;
    var spellBoardState : SpellBoardState;
    var turnDuration : TurnDuration;
  };

  type GameResult = { #WhiteWin; #BlackWin; #Draw };

  type EndState = { #Checkmate; #Stalemate; #Draw; #Timeout; #InsufficientMaterial };

  type RecordedMoveOld = {
    index : Nat;
    username : Text;
    team : Team;
    fromSquare : Nat;
    toSquare : Nat;
    notation : Text;
    gaveCheck : Bool;
    capturedPiece : ?PieceTypeOld;
    isCastling : Bool;
    promotion : ?PieceTypeOld;
    isEnPassant : Bool;
    timestamp : Timestamp;
  };
  type RecordedMove = {
    index : Nat;
    username : Text;
    team : Team;
    fromSquare : Nat;
    toSquare : Nat;
    notation : Text;
    gaveCheck : Bool;
    capturedPiece : ?PieceType;
    isCastling : Bool;
    promotion : ?PieceType;
    isEnPassant : Bool;
    timestamp : Timestamp;
  };
  type PlayerListEntry = {
    listPosition : Nat;
    principal : PseudoPrincipal;
    username : Text;
    team : Team;
    walletAddress : ?Text;
  };
  type TeamRoster = {
    team : Team;
    members : [PlayerListEntry];
    count : Nat;
  };
  type FinalBoardState = [?Text];

  type RecorderStoreOld = {
    var moves : [var RecordedMoveOld];
    var playerList : [PlayerListEntry];
    var rosters : [TeamRoster];
    var result : ?GameResult;
    var endState : ?EndState;
    var finalMovePlayerOnTimeout : ?Text;
    var active : Bool;
    var concluded : Bool;
    var openingName : Text;
    var spellWinName : ?Text;
    var finalBoard : FinalBoardState;
    var stalePlayerList : [PlayerListEntry];
    var openingMoveCount : Nat;
  };

  type RecorderStore = {
    var moves : [var RecordedMove];
    var playerList : [PlayerListEntry];
    var rosters : [TeamRoster];
    var result : ?GameResult;
    var endState : ?EndState;
    var finalMovePlayerOnTimeout : ?Text;
    var active : Bool;
    var concluded : Bool;
    var openingName : Text;
    var spellWinName : ?Text;
    var finalBoard : FinalBoardState;
    var stalePlayerList : [PlayerListEntry];
    var openingMoveCount : Nat;
  };

  type ExerciseKind = {
    #PushUps;
    #Squats;
    #Crunches;
    #NinjaRoll;
    #Cartwheel;
  };

  type ExerciseAssignmentOld = {
    index : Nat;
    lostTeam : Team;
    capturedPiece : PieceTypeOld;
    reps : Nat;
    exercise : ExerciseKind;
    timestamp : Timestamp;
    trigger : ?TriggerType;
    moveIndex : Nat;
  };
  type ExerciseStoreOld = { var items : [var ExerciseAssignmentOld] };

  type ExerciseAssignment = {
    index : Nat;
    lostTeam : Team;
    capturedPiece : PieceType;
    reps : Nat;
    exercise : ExerciseKind;
    timestamp : Timestamp;
    trigger : ?TriggerType;
    moveIndex : Nat;
  };
  type ExerciseStore = { var items : [var ExerciseAssignment] };

  type DrinkingAssignmentOld = {
    index : Nat;
    lostTeam : Team;
    capturedPiece : PieceTypeOld;
    drinks : Nat;
    timestamp : Timestamp;
    trigger : ?TriggerType;
    moveIndex : Nat;
  };
  type DrinkingStoreOld = { var items : [var DrinkingAssignmentOld] };

  type DrinkingAssignment = {
    index : Nat;
    lostTeam : Team;
    capturedPiece : PieceType;
    drinks : Nat;
    timestamp : Timestamp;
    trigger : ?TriggerType;
    moveIndex : Nat;
  };
  type DrinkingStore = { var items : [var DrinkingAssignment] };

  type RecipientRole = { #Winner; #Drawer };
  type MintMetadata = {
    gameResult : GameResult;
    endState : EndState;
    finalBoardState : FinalBoardState;
    recipientRole : RecipientRole;
    recipientTeam : Team;
    recipientUsername : Text;
    recipientWalletAddress : Text;
    moveCount : Nat;
    concludedAt : Timestamp;
    gameNumber : Nat;
    spellId : Nat;
    spellName : Text;
  };
  type NftRecord = {
    tokenId : Nat;
    owner : Principal;
    metadata : MintMetadata;
    mintedAt : Timestamp;
  };
  type MintOutcome = {
    #succeeded : { tokenId : Nat };
    #skipped : Text;
    #failed : Text;
  };

  type MintAttempt = {
    id : Nat;
    gameNumber : Nat;
    recipientWalletAddress : Text;
    recipientUsername : Text;
    recipientTeam : Team;
    recipientRole : RecipientRole;
    outcome : MintOutcome;
    attemptedAt : Timestamp;
  };

  type NftStore = {
    var nextTokenId : Nat;
    var nfts : [var NftRecord];
    var nextMintAttemptId : Nat;
    var mintAttempts : [var MintAttempt];
  };

  type Vote = {
    startingPosition : StartingPosition;
    spellUse : SpellUse;
    turnDuration : TurnDuration;
  };
  type VoteStore = { var items : Map.Map<PseudoPrincipal, Vote> };

  type GameSettingsSnapshot = {
    startingPosition : StartingPosition;
    spellUse : SpellUse;
    turnDuration : TurnDuration;
    standardCount : Nat;
    randomCount : Nat;
    spellOnCount : Nat;
    spellOffCount : Nat;
    twoMinuteCount : Nat;
    ninetySecondCount : Nat;
    oneMinuteCount : Nat;
  };
  type VoteSnapshotStore = { var snapshot : GameSettingsSnapshot };

  type PbppInformationEntry = {
    timestamp : Timestamp;
    content : Text;
  };
  type PbppInformationStore = { var entries : [var PbppInformationEntry] };

  type Pot = { #One; #Ten; #Hundred; #Thousand };
  type Prediction = { #White; #Black; #Draw };
  type BetSubmission = {
    pot : Pot;
    prediction : Prediction;
    playerPrincipal : PseudoPrincipal;
    displayUsername : Text;
    anonymous : Bool;
  };
  type BetRecord = {
    id : Nat;
    bet : BetSubmission;
    timestamp : Timestamp;
  };
  type BetGameResult = { #White; #Black; #Draw };
  type ResultRecord = {
    id : Nat;
    result : BetGameResult;
    timestamp : Timestamp;
  };
  type BetStore = {
    var nextBetId : Nat;
    var bets : [var BetRecord];
    var nextResultId : Nat;
    var results : [var ResultRecord];
    var pbppCanisterPrincipal : Principal;
    var jalcaPrincipal : Principal;
  };

  type BurnedSpellCategory = {
    #SubaoVe;
    #Minor;
    #Major;
    #Balls;
  };
  type SpellCastOutcomeOld = {
    #succeeded;
    #prevented;
    #noEffect;
  };
  type SpellCastOutcome = {
    #succeeded;
    #prevented;
    #noEffect;
    #noKnight;
    #noBishop;
    #noSquare;
  };
  type BurnedSpellOld = {
    spellName : Text;
    gameNumber : Nat;
    team : Team;
    category : BurnedSpellCategory;
    outcome : SpellCastOutcomeOld;
  };
  type TeamWindowOld = {
    minorMajorSpells : [BurnedSpellOld];
    subaoVeSpells : [BurnedSpellOld];
  };
  type BurnStateOld = {
    var burnOccurredThisTurn : Bool;
    var burnedByTeam : ?Team;
    var whiteWindow : TeamWindowOld;
    var blackWindow : TeamWindowOld;
  };
  type BurnStoreOld = { var state : BurnStateOld };

  type BurnedSpell = {
    spellName : Text;
    gameNumber : Nat;
    team : Team;
    category : BurnedSpellCategory;
    outcome : SpellCastOutcome;
  };
  type TeamWindow = {
    minorMajorSpells : [BurnedSpell];
    subaoVeSpells : [BurnedSpell];
  };
  type BurnState = {
    var burnOccurredThisTurn : Bool;
    var burnedByTeam : ?Team;
    var whiteWindow : TeamWindow;
    var blackWindow : TeamWindow;
  };
  type BurnStore = { var state : BurnState };

  type Outcome = { #black; #draw; #white };
  type RealBet = {
    amount_e8s : Nat;
    anonymous : Bool;
    block_index : Nat;
    game_id : Text;
    outcome : Outcome;
    placed_at : Nat;
    player : Principal;
    pot_tier : Nat;
    username : Text;
    wallet_address : Text;
  };
  type RealBetRecord = {
    id : Nat;
    bet : RealBet;
    timestamp : Timestamp;
  };
  type SettlementResult = {
    game_id : Text;
    outcome : Outcome;
    settled_at : Nat;
  };
  type SettlementRecord = {
    id : Nat;
    settlement : SettlementResult;
    timestamp : Timestamp;
  };
  type RealBetStore = {
    var nextBetId : Nat;
    var bets : [var RealBetRecord];
    var nextSettlementId : Nat;
    var settlements : [var SettlementRecord];
  };

  type KickKey = {
    target : PseudoPrincipal;
    kicker : PseudoPrincipal;
  };
  type KickVote = {
    target : PseudoPrincipal;
    kicker : PseudoPrincipal;
  };
  type KickStore = { var votes : Map.Map<KickKey, KickVote> };

  type ApprovalState = {
    player : PseudoPrincipal;
    collection : Text;
    spender : Text;
    granted : Bool;
    grantedAt : Timestamp;
    lastConsentError : ?Text;
  };
  type ApprovalStore = {
    var states : [(PseudoPrincipal, ApprovalState)];
  };

  type SpellKind = {
    #SubaoVe;
    #Minor;
    #Major;
    #Balls;
  };
  type SpellResolutionOutcome = {
    #fired;
    #cancelled;
    #legacy;
  };
  type SpellResolution = {
    attacker : Team;
    defender : Team;
    spellValue : Nat;
    shieldBefore : Nat;
    shieldAfter : Nat;
    outcome : SpellResolutionOutcome;
    firesOnBoard : Bool;
  };

  type BurnAndPlayResultOld = {
    tokenId : Nat;
    spellName : Text;
    gameNumber : ?Nat;
    team : Team;
    kind : SpellKind;
    resolution : ?SpellResolution;
    appliedColour : ?BallsColourFamily;
    appliedOpponentImage : ?OpponentBoardImage;
    legacyReason : ?LegacyReason;
    spellCheckWin : ?Team;
    castOutcome : ?SpellCastOutcomeOld;
    removedSquares : [Nat];
    transformedSquares : [Nat];
    insufficientMaterial : Bool;
  };

  type ShieldResolutionStateOld = {
    var whiteShield : Nat;
    var blackShield : Nat;
    var lastBurnAndPlay : ?BurnAndPlayResultOld;
  };
  type ShieldResolutionStoreOld = { var state : ShieldResolutionStateOld };

  type BurnAndPlayResult = {
    tokenId : Nat;
    spellName : Text;
    gameNumber : ?Nat;
    team : Team;
    kind : SpellKind;
    resolution : ?SpellResolution;
    appliedColour : ?BallsColourFamily;
    appliedOpponentImage : ?OpponentBoardImage;
    legacyReason : ?LegacyReason;
    spellCheckWin : ?Team;
    castOutcome : ?SpellCastOutcome;
    removedSquares : [Nat];
    transformedSquares : [Nat];
    insufficientMaterial : Bool;
  };

  type ShieldResolutionState = {
    var whiteShield : Nat;
    var blackShield : Nat;
    var lastBurnAndPlay : ?BurnAndPlayResult;
  };
  type ShieldResolutionStore = { var state : ShieldResolutionState };

  type StorySection = {
    var text : Text;
    var deleteCount : Nat;
    var keepCount : Nat;
    var deleted : Bool;
    var deleteVoters : [var Principal];
    var keepVoters : [var Principal];
  };
  type StoryStore = {
    var author : ?Principal;
    var sections : [var StorySection];
  };

  type GuaranteedEntry = {
    username : Text;
    walletAddress : ?Text;
    betVerified : Bool;
  };
  type GuaranteedStore = { var items : Map.Map<Text, GuaranteedEntry> };

  type RosterBinding = {
    principal : Principal;
    displayName : Text;
  };
  type RosterBindingStore = { var items : Map.Map<Text, RosterBinding> };

  type WinnerEntry = {
    displayName : Text;
    wins : Nat;
    lastWinGame : Nat;
  };
  type WinnerStore = { var items : Map.Map<Principal, WinnerEntry> };

  type CompWinEntry = {
    displayName : Text;
    wins : Nat;
    order : Nat;
  };
  type CompWinStore = {
    var items : Map.Map<Principal, CompWinEntry>;
    var nextOrder : Nat;
  };

  type ArchivedPlacement = {
    principal : Principal;
    displayName : Text;
    wins : Nat;
  };
  type ArchivedCompetition = {
    sunday : Timestamp;
    winner : ?ArchivedPlacement;
    runnerUp : ?ArchivedPlacement;
  };
  type CompArchiveStore = { var items : [var ArchivedCompetition] };

  type CompFinalizeMarker = { var lastFinalizedSunday : Timestamp };

  type ArchivedPlacement10 = {
    rank : Nat;
    principal : Principal;
    displayName : Text;
    wins : Nat;
    prizeE8s : Nat;
  };
  type ArchivedCompetition10 = {
    sunday : Timestamp;
    placements : [ArchivedPlacement10];
  };
  type CompArchive10Store = { var items : [var ArchivedCompetition10] };
  type CompFinalize10Marker = { var lastFinalizedSunday : Timestamp };

  type PrizeAllocation = {
    sunday : Timestamp;
    poolE8s : Nat;
    firstPrizeE8s : Nat;
    rankPrizesE8s : [Nat];
  };
  type PrizeAllocationStore = {
    var items : [(Timestamp, PrizeAllocation)];
  };

  type ClaimState = {
    #claimable;
    #paying;
    #paid;
  };
  type PrizeClaim = {
    competition : Timestamp;
    rank : Nat;
    state : ClaimState;
    recipient : ?Principal;
    amountE8s : Nat;
    blockIndex : ?Nat;
    manualCheck : Bool;
  };
  type PrizeClaimStore = {
    var items : [(Timestamp, Nat, PrizeClaim)];
  };
  type PrizeCanisterConfig = {
    var principal : Principal;
  };

  // OldActor matches the previous deployed version exactly: the NewActor of
  // 20261119_000000.mo (28 actor fields).
  type OldActor = {
    var gameState : GameStateOld;
    players : PlayerStore;
    recorder : RecorderStoreOld;
    exerciseStore : ExerciseStoreOld;
    drinkingStore : DrinkingStoreOld;
    nftStore : NftStore;
    voteStore : VoteStore;
    voteSnapshotStore : VoteSnapshotStore;
    pbppInformationStore : PbppInformationStore;
    betStore : BetStore;
    burnStore : BurnStoreOld;
    realBetStore : RealBetStore;
    kickStore : KickStore;
    approvalStore : ApprovalStore;
    shieldResolutionStore : ShieldResolutionStoreOld;
    storyStore : StoryStore;
    accessControlState : AccessControl.AccessControlState;
    guaranteedStore : GuaranteedStore;
    rosterBindings : RosterBindingStore;
    winnerStore : WinnerStore;
    compWinStore : CompWinStore;
    compArchiveStore : CompArchiveStore;
    compFinalizeMarker : CompFinalizeMarker;
    compArchive10Store : CompArchive10Store;
    compFinalize10Marker : CompFinalize10Marker;
    prizeAllocationStore : PrizeAllocationStore;
    prizeClaimStore : PrizeClaimStore;
    prizeCanisterConfig : PrizeCanisterConfig;
  };

  // NewActor: the same fields with the widened PieceType / SpellCastOutcome.
  type NewActor = {
    var gameState : GameState;
    players : PlayerStore;
    recorder : RecorderStore;
    exerciseStore : ExerciseStore;
    drinkingStore : DrinkingStore;
    nftStore : NftStore;
    voteStore : VoteStore;
    voteSnapshotStore : VoteSnapshotStore;
    pbppInformationStore : PbppInformationStore;
    betStore : BetStore;
    burnStore : BurnStore;
    realBetStore : RealBetStore;
    kickStore : KickStore;
    approvalStore : ApprovalStore;
    shieldResolutionStore : ShieldResolutionStore;
    storyStore : StoryStore;
    accessControlState : AccessControl.AccessControlState;
    guaranteedStore : GuaranteedStore;
    rosterBindings : RosterBindingStore;
    winnerStore : WinnerStore;
    compWinStore : CompWinStore;
    compArchiveStore : CompArchiveStore;
    compFinalizeMarker : CompFinalizeMarker;
    compArchive10Store : CompArchive10Store;
    compFinalize10Marker : CompFinalize10Marker;
    prizeAllocationStore : PrizeAllocationStore;
    prizeClaimStore : PrizeClaimStore;
    prizeCanisterConfig : PrizeCanisterConfig;
  };

  func mapPieceType(p : PieceTypeOld) : PieceType {
    switch (p) {
      case (#Pawn) #Pawn;
      case (#Rook) #Rook;
      case (#Knight) #Knight;
      case (#Bishop) #Bishop;
      case (#Queen) #Queen;
      case (#King) #King;
    };
  };

  func mapOptPieceType(p : ?PieceTypeOld) : ?PieceType {
    switch (p) {
      case null null;
      case (?t) ?mapPieceType(t);
    };
  };

  func mapOutcome(o : SpellCastOutcomeOld) : SpellCastOutcome {
    switch (o) {
      case (#succeeded) #succeeded;
      case (#prevented) #prevented;
      case (#noEffect) #noEffect;
    };
  };

  func mapOptOutcome(o : ?SpellCastOutcomeOld) : ?SpellCastOutcome {
    switch (o) {
      case null null;
      case (?x) ?mapOutcome(x);
    };
  };

  func mapSquare(s : ?PieceOld) : ?Piece {
    switch (s) {
      case null null;
      case (?p) ?{
        pieceType = mapPieceType(p.pieceType);
        color = p.color;
        summoned = p.summoned;
      };
    };
  };

  func migrateGameState(g : GameStateOld) : GameState {
    {
      var board = Array.map<?PieceOld, ?Piece>(g.board, mapSquare);
      var currentTurn = g.currentTurn;
      var turnStartTime = g.turnStartTime;
      var turnTimeLimitMs = g.turnTimeLimitMs;
      var moveMakerPrincipal = g.moveMakerPrincipal;
      var gamePhase = g.gamePhase;
      var celebrationEndTime = g.celebrationEndTime;
      var winner = g.winner;
      var openingName = g.openingName;
      var spellWinName = g.spellWinName;
      var gameNumber = g.gameNumber;
      var spellUseEnabled = g.spellUseEnabled;
      var spellBoardState = g.spellBoardState;
      var turnDuration = g.turnDuration;
    };
  };

  func migrateRecorder(r : RecorderStoreOld) : RecorderStore {
    let moves = VarArray.map<RecordedMoveOld, RecordedMove>(
      r.moves,
      func(m) {
        {
          index = m.index;
          username = m.username;
          team = m.team;
          fromSquare = m.fromSquare;
          toSquare = m.toSquare;
          notation = m.notation;
          gaveCheck = m.gaveCheck;
          capturedPiece = mapOptPieceType(m.capturedPiece);
          isCastling = m.isCastling;
          promotion = mapOptPieceType(m.promotion);
          isEnPassant = m.isEnPassant;
          timestamp = m.timestamp;
        };
      },
    );
    {
      var moves = moves;
      var playerList = r.playerList;
      var rosters = r.rosters;
      var result = r.result;
      var endState = r.endState;
      var finalMovePlayerOnTimeout = r.finalMovePlayerOnTimeout;
      var active = r.active;
      var concluded = r.concluded;
      var openingName = r.openingName;
      var spellWinName = r.spellWinName;
      var finalBoard = r.finalBoard;
      var stalePlayerList = r.stalePlayerList;
      var openingMoveCount = r.openingMoveCount;
    };
  };

  func migrateExercise(s : ExerciseStoreOld) : ExerciseStore {
    let items = VarArray.map<ExerciseAssignmentOld, ExerciseAssignment>(
      s.items,
      func(a) {
        {
          index = a.index;
          lostTeam = a.lostTeam;
          capturedPiece = mapPieceType(a.capturedPiece);
          reps = a.reps;
          exercise = a.exercise;
          timestamp = a.timestamp;
          trigger = a.trigger;
          moveIndex = a.moveIndex;
        };
      },
    );
    { var items = items };
  };

  func migrateDrinking(s : DrinkingStoreOld) : DrinkingStore {
    let items = VarArray.map<DrinkingAssignmentOld, DrinkingAssignment>(
      s.items,
      func(a) {
        {
          index = a.index;
          lostTeam = a.lostTeam;
          capturedPiece = mapPieceType(a.capturedPiece);
          drinks = a.drinks;
          timestamp = a.timestamp;
          trigger = a.trigger;
          moveIndex = a.moveIndex;
        };
      },
    );
    { var items = items };
  };

  func mapBurned(b : BurnedSpellOld) : BurnedSpell {
    {
      spellName = b.spellName;
      gameNumber = b.gameNumber;
      team = b.team;
      category = b.category;
      outcome = mapOutcome(b.outcome);
    };
  };

  func mapWindow(w : TeamWindowOld) : TeamWindow {
    {
      minorMajorSpells = Array.map<BurnedSpellOld, BurnedSpell>(w.minorMajorSpells, mapBurned);
      subaoVeSpells = Array.map<BurnedSpellOld, BurnedSpell>(w.subaoVeSpells, mapBurned);
    };
  };

  func migrateBurn(s : BurnStoreOld) : BurnStore {
    {
      var state = {
        var burnOccurredThisTurn = s.state.burnOccurredThisTurn;
        var burnedByTeam = s.state.burnedByTeam;
        var whiteWindow = mapWindow(s.state.whiteWindow);
        var blackWindow = mapWindow(s.state.blackWindow);
      };
    };
  };

  func mapBurnAndPlay(r : BurnAndPlayResultOld) : BurnAndPlayResult {
    {
      tokenId = r.tokenId;
      spellName = r.spellName;
      gameNumber = r.gameNumber;
      team = r.team;
      kind = r.kind;
      resolution = r.resolution;
      appliedColour = r.appliedColour;
      appliedOpponentImage = r.appliedOpponentImage;
      legacyReason = r.legacyReason;
      spellCheckWin = r.spellCheckWin;
      castOutcome = mapOptOutcome(r.castOutcome);
      removedSquares = r.removedSquares;
      transformedSquares = r.transformedSquares;
      insufficientMaterial = r.insufficientMaterial;
    };
  };

  func migrateShield(s : ShieldResolutionStoreOld) : ShieldResolutionStore {
    let last : ?BurnAndPlayResult = switch (s.state.lastBurnAndPlay) {
      case null null;
      case (?r) ?mapBurnAndPlay(r);
    };
    {
      var state = {
        var whiteShield = s.state.whiteShield;
        var blackShield = s.state.blackShield;
        var lastBurnAndPlay = last;
      };
    };
  };

  public func migration(old : OldActor) : NewActor {
    {
      var gameState = migrateGameState(old.gameState);
      players = old.players;
      recorder = migrateRecorder(old.recorder);
      exerciseStore = migrateExercise(old.exerciseStore);
      drinkingStore = migrateDrinking(old.drinkingStore);
      nftStore = old.nftStore;
      voteStore = old.voteStore;
      voteSnapshotStore = old.voteSnapshotStore;
      pbppInformationStore = old.pbppInformationStore;
      betStore = old.betStore;
      burnStore = migrateBurn(old.burnStore);
      realBetStore = old.realBetStore;
      kickStore = old.kickStore;
      approvalStore = old.approvalStore;
      shieldResolutionStore = migrateShield(old.shieldResolutionStore);
      storyStore = old.storyStore;
      accessControlState = old.accessControlState;
      guaranteedStore = old.guaranteedStore;
      rosterBindings = old.rosterBindings;
      winnerStore = old.winnerStore;
      compWinStore = old.compWinStore;
      compArchiveStore = old.compArchiveStore;
      compFinalizeMarker = old.compFinalizeMarker;
      compArchive10Store = old.compArchive10Store;
      compFinalize10Marker = old.compFinalize10Marker;
      prizeAllocationStore = old.prizeAllocationStore;
      prizeClaimStore = old.prizeClaimStore;
      prizeCanisterConfig = old.prizeCanisterConfig;
    };
  };
};
