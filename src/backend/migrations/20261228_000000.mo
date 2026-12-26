import Array "mo:core/Array";
import Map "mo:core/Map";
import Principal "mo:core/Principal";
import AccessControl "mo:caffeineai-authorization/access-control";

module {
  // Changes the Armillaria board: no names, no word filter, every entry kept.
  //
  // `armillariaStore` (added by 20261227_000000.mo, deployed with a `name` on every post)
  // changes shape: the `name` of each post is dropped. The board then starts with sixteen
  // entries written by the town's characters (numbers 1 to 16, author = the management
  // canister's id, which can never sign anything, so nobody can delete them). Any posts
  // already on the board follow them, keeping their order, text and time; their numbers
  // move up by sixteen. Every other actor field carries through untouched.
  //
  // `OldActor` is the NewActor of 20261227_000000.mo (the deployed version).

  type Team = { #White; #Black };

  type PieceType = { #Pawn; #Rook; #Knight; #Bishop; #Queen; #King; #Paladin };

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

  type SpellCastOutcome = {
    #succeeded;
    #prevented;
    #noEffect;
    #noKnight;
    #noBishop;
    #noSquare;
  };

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

  // Jalca-bot slayers, keyed by the bound Internet Identity principal: six
  // checkmate counters per player, one per Jalca bot in rotation order.
  type BotSlayerStore = { var items : Map.Map<Principal, [Nat]> };

  // Spells kept in an Internet Identity account (see types/spell-inventory.mo).
  type InventoryItem = {
    id : Nat;
    spellName : Text;
    gameNumber : Nat;
  };

  // The Jalca bot chosen for the current play (see types/chess-game.mo).
  type BotSetting = { tier : Nat; persona : Nat };
  type BotSettingStore = { var value : ?BotSetting };

  type SpellInventoryStore = {
    var items : Map.Map<Principal, [InventoryItem]>;
    var nextId : Nat;
    var walletChosen : Map.Map<Principal, Bool>;
  };

  type QuestProgress = {
    realmsDone : [Nat];
    sectionReached : [(Nat, Nat)];
    unlockedStages : [Text];
    perks : [Text];
    updatedAt : Int;
  };

  type QuestProgressStore = { var items : Map.Map<Principal, QuestProgress> };

  type DiseasedPiece = {
    square : Nat;
    turnsLeft : Nat;
    spreads : Bool;
  };

  type DiseaseStore = { var items : [DiseasedPiece] };

  type FearStore = { var white : Nat; var black : Nat };

  type SpeedRunRecord = {
    name : Text;
    best : [(Text, Nat)];
    updatedAt : Int;
  };

  type SpeedRunStore = { var items : Map.Map<Principal, SpeedRunRecord> };

  type OldArmPost = {
    id : Nat;
    author : Principal;
    name : Text;
    text : Text;
    at : Int;
  };

  type OldArmillariaStore = {
    var posts : [OldArmPost];
    var nextId : Nat;
    var lastAt : Map.Map<Principal, Int>;
  };

  type ArmPost = {
    id : Nat;
    author : Principal;
    text : Text;
    at : Int;
  };

  type ArmillariaStore = {
    var posts : [ArmPost];
    var nextId : Nat;
    var lastAt : Map.Map<Principal, Int>;
  };

  type OldActor = {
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
    botSlayerStore : BotSlayerStore;
    spellInventoryStore : SpellInventoryStore;
    botSettingStore : BotSettingStore;
    questProgressStore : QuestProgressStore;
    diseaseStore : DiseaseStore;
    fearStore : FearStore;
    speedRunStore : SpeedRunStore;
    armillariaStore : OldArmillariaStore;
  };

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
    botSlayerStore : BotSlayerStore;
    spellInventoryStore : SpellInventoryStore;
    botSettingStore : BotSettingStore;
    questProgressStore : QuestProgressStore;
    diseaseStore : DiseaseStore;
    fearStore : FearStore;
    speedRunStore : SpeedRunStore;
    armillariaStore : ArmillariaStore;
  };

  public func migration(old : OldActor) : NewActor {
    let seedAuthor : Principal = Principal.fromText("aaaaa-aa");
    let seeds : [ArmPost] = [
      { id = 1; author = seedAuthor; text = "Opened my shop on the first dry day. Shelves are thin, the road is long. Keep the lamps lit and trade will come. - W"; at = 1796893200_000_000_000 },
      { id = 2; author = seedAuthor; text = "The theatre is empty, mate, but the dummy still laughs. Light the lamps and they'll come. I'm on nobody's side. - D"; at = 1796998620_000_000_000 },
      { id = 3; author = seedAuthor; text = "Forged the gate hinges myself. A town is only as strong as its weakest joint. Slow work, honest iron. We'll hold. - L"; at = 1797104040_000_000_000 },
      { id = 4; author = seedAuthor; text = "River's low and the fish are wary. Someone is selling us empty nets. I'll keep casting. Prove me wrong, town. - Z"; at = 1797169860_000_000_000 },
      { id = 5; author = seedAuthor; text = "Watched the carts crawl over the bridge. A faster ford, a wider road, bigger barns, and then this town grows. - H"; at = 1797271680_000_000_000 },
      { id = 6; author = seedAuthor; text = "Carving a whole new world out of oak, board by board. First of its kind in these hills. Tell me what splits. - HS"; at = 1797337500_000_000_000 },
      { id = 7; author = seedAuthor; text = "Our town is lovely and nobody knows it. Paint bolder signs, send word down the river. A hidden town is a dead one. - Ja"; at = 1797442920_000_000_000 },
      { id = 8; author = seedAuthor; text = "I only play cups and ball. Trust or cheat? Folk say trust, then lift the cup. I hope this town proves them wrong. - T"; at = 1797508740_000_000_000 },
      { id = 9; author = seedAuthor; text = "Coin is scarce, trust scarcer. I'll lend to anyone who stays. A town that pays its debts is a town that lasts. - R"; at = 1797610560_000_000_000 },
      { id = 10; author = seedAuthor; text = "hi i walk to the big mushroom it so big. spoon hide again. i hope the town get more cows and red fishes - C"; at = 1797676380_000_000_000 },
      { id = 11; author = seedAuthor; text = "Hello everybody. I hope this town stays kind. Cow, I'm right here if you want to talk. - Sp"; at = 1797781800_000_000_000 },
      { id = 12; author = seedAuthor; text = "Moving a house across the hills was easy. Escaping the bears was not. Thank you for the rescue. I mean to stay and farm. - U"; at = 1797844020_000_000_000 },
      { id = 13; author = seedAuthor; text = "Jerry's not going anywhere. Swept the town, swept the mazes. Grumbling never mended a roof. Work or hush. - Je"; at = 1797949440_000_000_000 },
      { id = 14; author = seedAuthor; text = "Guarding the gate. None pass without proof. A town with no gate is only a field. Ask me of any distraction. - XB"; at = 1798054860_000_000_000 },
      { id = 15; author = seedAuthor; text = "Small stove, small cart, small comforts. Ask Xander of the distractions first, then me. Mine are better. - Sm"; at = 1798120680_000_000_000 },
      { id = 16; author = seedAuthor; text = "The sheet drinks ink and keeps it. Write kindly, or at least briefly. - Sn"; at = 1798222500_000_000_000 }
    ];
    let moved : [ArmPost] = Array.map<OldArmPost, ArmPost>(
      old.armillariaStore.posts,
      func(p : OldArmPost) : ArmPost { { id = p.id + 16; author = p.author; text = p.text; at = p.at } },
    );
    {
      var gameState = old.gameState;
      players = old.players;
      recorder = old.recorder;
      exerciseStore = old.exerciseStore;
      drinkingStore = old.drinkingStore;
      nftStore = old.nftStore;
      voteStore = old.voteStore;
      voteSnapshotStore = old.voteSnapshotStore;
      pbppInformationStore = old.pbppInformationStore;
      betStore = old.betStore;
      burnStore = old.burnStore;
      realBetStore = old.realBetStore;
      kickStore = old.kickStore;
      approvalStore = old.approvalStore;
      shieldResolutionStore = old.shieldResolutionStore;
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
      botSlayerStore = old.botSlayerStore;
      spellInventoryStore = old.spellInventoryStore;
      botSettingStore = old.botSettingStore;
      questProgressStore = old.questProgressStore;
      diseaseStore = old.diseaseStore;
      fearStore = old.fearStore;
      speedRunStore = old.speedRunStore;
      armillariaStore = {
        var posts = Array.concat<ArmPost>(seeds, moved);
        var nextId = old.armillariaStore.nextId + 16;
        var lastAt = old.armillariaStore.lastAt;
      };
    };
  };
};
