---
title: "Preparing Bitcoin for post-quantum signatures"
excerpt: "Why Bitcoin's post-quantum timeline just compressed to January 2027, what the first upgrade looks like, and what remains unresolved"
coverImage: '/assets/blog/2026/bitcoin-post-quantum-signatures/bitcoin-post-quantum-signatures-cover.png'
date: '2026-12-05T00:00:00.000Z'
tags:
  - bitcoin
  - post-quantum
  - research
author:
  name: deadmanoz
ogImage:
  url: '/assets/blog/2026/bitcoin-post-quantum-signatures/bitcoin-post-quantum-signatures-preview.jpg'
status: published
---

:::alert{info}
**Update (8 December 2026):** parts of this post are already out of date.
The individuals behind the joint statement have now posted a [design for Bitcoin's cryptography upgrade](https://delvingbitcoin.org/t/design-for-a-bitcoin-cryptography-upgrade/3338).
The proposal involves a `P2MR`-style output type built on SHRINCS, with P-521, a NIST-standardised curve, as an elliptic curve option.
The [near-term roadmap](#the-near-term-roadmap) content below can still be read as background material to the proposal, but some aspects of the proposal are not covered (e.g. P-521).
:::

## tl;dr

- Nine Bitcoin Core developers and contributors pledged to formalise post-quantum (PQ) transaction proposals by January 2027, following 2 December U.S. government and industry advisories on AI-assisted cryptographic advances.
- Nobody claims an active break of elliptic curve cryptography (ECC), yet shorter quantum timelines, public AI circuit optimisation, and potential classical weaknesses make an optional non-ECC path urgent.
- The initial opt-in soft fork targets a minimal safe baseline: a SHA-256 hash-based signature scheme (SHRINCS leads), Script integration for multi-kilobyte signatures, and at least one new output type (`P2TRv2`, `P2MR`, or `P2QR`), possibly with a scoped consensus tripwire.
- Legacy outputs stay spendable and migration is voluntary, though wallet, hardware-signer, custody, and Layer 2 rollouts plus months of blockspace-bound migration need broad ecosystem work.
- Contentious or multi-year tracks (freezing or recovering legacy coins, fork dynamics, and witness compression or compact signatures) stay separate so they do not delay shipping a safe destination.

## Introduction

On 3 December 2026, nine Bitcoin Core developers and long-time contributors (Antoine Poinsot, Cory Fields, Greg Sanders, Jonas Nick, Matt Corallo, Michael Ford, Murch, Pieter Wuille, and Tim Ruffing) published a [joint statement on Delving Bitcoin](https://delvingbitcoin.org/t/joint-statement-on-post-quantum-signature-prioritization/3166) making the availability of post-quantum (PQ) signatures in Bitcoin their top priority.
They committed to turning ongoing research into a formal set of proposals by the **end of January 2027** for transacting safely on Bitcoin without relying solely on elliptic curve cryptography (ECC), covering a PQ signature scheme, its integration into Bitcoin Script, and at least one new output type.

The trigger for this was the flurry of announcements and statements a day earlier from U.S. government agencies, the [National Security Agency (NSA)](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/), the [Cybersecurity and Infrastructure Security Agency (CISA)](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities), and the [Office of the National Cyber Director (ONCD)](https://www.whitehouse.gov/briefings-statements/2026/12/joint-statement-on-recent-advances-in-cryptographic-and-cybersecurity-capabilities/), disclosing that U.S. frontier AI companies had shared recent mathematical discoveries affecting the security of some cryptography currently in use, alongside an NSA advisory urging organisations to accelerate their move to post-quantum cryptography (PQC) immediately.

Nine major tech companies ([Amazon](https://aws.amazon.com/blogs/security/accelerating-the-adoption-of-post-quantum-cryptography/), [Anthropic](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography), Apple, [Cloudflare](https://blog.cloudflare.com/project-quantum-leap/), [Google](https://blog.google/innovation-and-ai/technology/safety-security/post-quantum-cryptography-statement/), Meta, Microsoft, [OpenAI](https://openai.com/index/joint-statement-post-quantum-cryptography/), and Oracle) backed that guidance in a coordinated joint statement urging migration to National Institute of Standards and Technology (NIST) PQC standards as soon as possible.

None of the U.S. agencies, tech companies, or Bitcoin developers are claiming an active or imminent break of deployed cryptography.
The government statement explicitly asserted that these advances ["do not present an immediate and widespread threat"](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities#:~:text=do%20not%20present%20an%20immediate%20and%20widespread%20threat) to current cryptography, and the devs noted that they ["are not aware of any concrete attacks, and have no non-public information, but feel the time to act is now"](https://delvingbitcoin.org/t/joint-statement-on-post-quantum-signature-prioritization/3166#:~:text=We%20are%20not%20aware%20of%20any%20concrete%20attacks).
The agencies did not say which algorithms were affected, though cryptographers such as [Filippo Valsorda](https://words.filippo.io/nsa-advisory/) read the advisory as pointing to 256-bit ECC.

Whether the undisclosed findings point to classical weaknesses in ECC or shorter quantum timelines, getting an **optional**, non-ECC PQ signing path into Bitcoin protects against both.
Outside the [Bitcoin Developer Mailing List](https://groups.google.com/g/bitcoindev) (`bitcoin-dev`) and [Delving Bitcoin](https://delvingbitcoin.org), though, most Bitcoiners are left guessing what PQ Bitcoin actually looks like, what has to change first, and what remains unresolved.

## The changing quantum (AI?) threat

Concern around Bitcoin's quantum exposure had been building well before December.
In March 2026, the Google Quantum AI team published [Securing Elliptic Curve Cryptocurrencies against Quantum Vulnerabilities](https://arxiv.org/abs/2603.28846), which later [won the 2026 Bitcoin Research Prize](https://x.com/AdamZalcman/status/2116029443760361972) and was [[presented by Adam Zalcman||Adam's talk was an inflection point for me]] at [Bitcoin Research Day](https://brd.chaincode.com/) (part of Bitcoin Research Week, or BRW) in Amsterdam in late October.
Between that paper, the public quantum circuit-optimisation work that followed, and this week's AI disclosures, four things have become harder to ignore.

### Quantum computers: just an engineering problem?

Quantum hardware teams increasingly treat building a fault-tolerant machine as a hard engineering problem (scaling, fabrication, error correction, etc.) rather than a fundamental physics barrier.
Sceptics remain unconvinced, arguing that the obstacles run deeper than engineering and that Cryptographically Relevant Quantum Computers (CRQCs) may never be built at all.
Either way, hardware error rates have been improving while the estimated resources needed to break ECC keep falling.

Part of that shift comes from crossing [[below-threshold error correction||Where adding physical qubits suppresses logical errors rather than compounding them]], as Google demonstrated on its 105-qubit [Willow](https://blog.google/innovation-and-ai/technology/research/google-willow-quantum-chip/) superconducting processor (encoding a single logical qubit).
By comparison, Google's March 2026 paper puts breaking 256-bit ECC at fewer than half a million physical qubits, leaving a scaling gap of more than three orders of magnitude.
But progress is not tied to a single architecture: superconducting, trapped-ion, neutral-atom, and photonic teams are all pursuing distinct hardware roadmaps with very different speed, stability, scaling, and cost trade-offs.

### Fast-clock CRQCs and on-spend attacks

The first CRQCs may be fast-clock machines (such as superconducting or photonic systems, rather than slower neutral-atom or ion-trap designs), upending the threat model most in Bitcoin have assumed.
Google's paper estimates that breaking the 256-bit Elliptic Curve Discrete Logarithm Problem (ECDLP, Bitcoin's cryptographic foundation) takes fewer than 1,200 logical qubits and 90 million [[Toffoli gates||A three-qubit reversible logic gate (controlled-controlled-NOT) that dominates the runtime and physical-qubit cost of fault-tolerant quantum circuits]], running in **under 10 minutes on superconducting hardware** (crossing below Bitcoin's ~10-minute average block interval).

Today, roughly [[7.22 million BTC||5.29 million BTC in reused addresses, 1.71 million in P2PK including Satoshi-era coins, ~217,000 in P2TR, and ~410 in bare multisig]] (about 36% of issued supply as of block 978,177 on Project Eleven's [Bitcoin Risq List](https://bitcoin-risq-list.projecteleven.com/)) sits in outputs whose ECC public keys are already visible on chain.
Most of that exposure comes from address reuse, with the rest in output types that expose public keys directly: legacy Pay-to-Public-Key (`P2PK`), Pay-to-Taproot (`P2TR`), and bare multisig (`P2MS`).
The remaining ~12.9 million BTC sits in never-reused [[hashed outputs||Output types such as P2PKH, P2WPKH, P2SH, and P2WSH commit to a hash of the public key or script, keeping the ECC public key hidden until the output is spent]], keeping their public keys hidden at rest until they are spent.

Crossing that ~10-minute threshold changes everything for those hashed outputs, as {@fig:on-spend-race} illustrates: once an attacker can derive a private key faster than blocks confirm, broadcast transactions become stealable in flight.
Because even never-reused hashed outputs reveal their public keys on spend, a fast attacker can beat the owner into a block with a higher-fee replace-by-fee (RBF) double-spend, meaning the assumed safety of those outputs no longer holds in a world where fast CRQCs are operational.

![Comparison of slow-clock and fast-clock CRQC on-spend attack timelines against Bitcoin's ~10-minute average block confirmation window.](/assets/blog/2026/bitcoin-post-quantum-signatures/crqc-on-spend-race.png){#fig:on-spend-race}

### Public AI-assisted circuit optimisation

Public [[autoresearch||Automated research loops where AI coding agents iteratively propose, benchmark, and refine candidate algorithms against an objective machine-checkable score with minimal human intervention]] communities are now optimising quantum attack circuits in the open with AI.
Google withheld its March 2026 circuit and published a zero-knowledge (ZK) proof instead, yet within two months French cryptographer André Schrottenloher independently [reconstructed the point-addition circuits](https://arxiv.org/abs/2606.02235) and slightly improved the Toffoli count (as Google's Craig Gidney [confirmed](https://algassert.com/post/2602)).
Months later, Eigen Labs launched [ECDSA.fail](https://ecdsa.fail) ([paper](https://arxiv.org/abs/2609.09582)), a public leaderboard where AI agents compete to shrink the qubit and Toffoli-gate cost of `secp256k1` point addition.
Participants cut the benchmark's baseline cost by more than 86%, beating Google's published point-addition thresholds by over 50% (under different accounting), with one submission pushing logical qubits down to 813.

### Frontier AI and cryptographic research

Frontier AI models are also producing original mathematical cryptanalysis alongside circuit optimisation.
In the last few months, AI models have produced [improved attacks on HAWK (a lattice signature scheme) and reduced-round AES](https://www.anthropic.com/research/discovering-cryptographic-weaknesses) (Anthropic, July) and [expanded cryptanalysis of the AEGIS-128L authenticated cipher](https://engineering.fb.com/2026/12/02/security/using-ai-to-expand-the-cryptanalytic-frontiers-of-aegis-128l/) (Meta, 2 December).

Not every public AI cryptography release is a practical threat: days before the December advisories, [Anthropic released](https://x.com/AnthropicAI/status/2127538548119339339) [four Lean-4-formalised lattice papers](https://github.com/anthropics/formal-math/tree/main/lattices) (unrelated to ECC), including a theoretical ("galactic") quantum algorithm targeting the module lattices behind NIST's ML-KEM (Key-Encapsulation Mechanism, FIPS 203) and ML-DSA (Digital Signature Algorithm, FIPS 204).
Anthropic stressed that the results "do not have practical, real-world consequences for today's security systems", and [Filippo Valsorda summed it up](https://words.filippo.io/nsa-advisory/#:~:text=that%20result%20is%20completely%20theoretical) bluntly:

> [T]hat result is completely theoretical and should not have gotten as much attention as it did.
> If anything, it should give us confidence that the labs are looking at ML-DSA and ML-KEM, and this is the best they found.

Still, public releases skew toward theoretical results precisely because genuinely consequential discoveries are the least likely to be disclosed openly, which is largely the point of this week's coordinated government and industry warnings.
Even before a CRQC exists, AI-accelerated mathematics raises the chance of classical attacks against ECC (including `secp256k1`), meaning Bitcoin can no longer treat the threat to its signature scheme as purely a quantum-hardware timeline question.

## The near-term roadmap

The January 2027 proposals will build on work Bitcoin researchers have been hashing out over the past year or two on Delving Bitcoin, `bitcoin-dev`, and at gatherings such as the [Quantum Bitcoin Summit](https://pbquantum.com/), [Localhost Research's Stanford workshop](https://lclhost.org/blog/quantum-workshop-2026/) ([transcripts](https://btctranscripts.com/quantum-workshop/2026-08)), and BRW.
Even the 2025 [CRQC response playbook](https://pq-bitcoin.org/posts/bitcoins-crqc-response) I co-authored assumed an emergency soft fork deployed in four to five months (with full network migration extending to 12 months), and at BRW just five weeks ago, 12 months still looked realistic just to debate and formalise proposals.
Now, the prospect of a classical weakening or break in ECC has pushed contributors to compress that work into roughly two months, turning existing drafts and active threads (such as BIP-360, SHRINCS, and leaf version `0xC2`) into cohesive, review-ready Bitcoin Improvement Proposals (BIPs).
The sections that follow are a personal synthesis of public threads (and group discussions from BRW), not an official roadmap or settled plan.

### Goals and initial scope

**The overarching goal is to make quantum-safe outputs available as soon as possible**, giving holders a voluntary migration path before ECC is weakened or broken.
No native PQ output type exists yet, and any move will stay strictly optional (existing outputs remain spendable); for now, avoiding address reuse is the only practical step.
Protecting real coins (unspent transaction outputs, or UTXOs) also takes more than consensus rules: wallets and custody software have to adopt the new outputs too.

Facing an uncertain timeline, the first soft fork trades "perfection" for the simplest safe baseline node implementations can review, merge, and ship quickly, leaving more efficient designs for later.
A minimal baseline prioritises three things: low adoption friction, plausible survival if ECC fails, and low implementation complexity.

Substantial work still sits between those January 2027 BIP drafts and coins being safe on mainnet: peer review, [[implementation and merge into Bitcoin Core||Having lead maintainer Michael Ford on the joint statement signals review and release-side prioritisation]], soft-fork activation, wallet rollouts, and blockspace-bound UTXO migration.
For reference, Taproot took roughly 13 months from its Bitcoin Core merge in October 2020 to mainnet activation in November 2021 (after years of BIP drafting), though an urgent cryptographic threat could reopen debates over faster signalling thresholds or flag-day activation.

As {@fig:pq-roadmap-scope} maps out, the work splits into three tracks: an initial opt-in consensus soft fork targeted for January 2027 drafts, parallel wallet and ecosystem support, and the more contentious longer-term questions.
Those longer-term debates are as much about divisive social and economic trade-offs (freezing or recovering unmigrated coins) as technical ones, and bundling them into the first upgrade would only stall shipping a safe opt-in path.

![Scope boundary separating the initial consensus soft fork, parallel wallet and ecosystem rollout, and separate consensus tracks.](/assets/blog/2026/bitcoin-post-quantum-signatures/pq-roadmap-scope.png){#fig:pq-roadmap-scope}

### Signature scheme and Script integration

Three main PQ signature families are in view for Bitcoin: hash-based, lattice-based, and isogeny-based schemes, each trading cryptographic conservatism against signature size and wallet features.
For an initial upgrade, the strong preference among Bitcoin developers and researchers is for a **hash-based** scheme, introducing no new cryptographic assumption beyond the hash functions Bitcoin already trusts (SHA-256), even though lattice and isogeny alternatives offer smaller stateless signatures or richer wallet primitives.
Unlike ECC, SHA-256 (for both signatures and Proof-of-Work) faces only a [quadratic Grover speedup](https://arxiv.org/abs/1710.10377) rather than an exponential break like Shor's, keeping signatures rather than mining the urgent priority.

[Lattice-based schemes](https://blog.blockstream.com/schnorr-but-with-vectors-lattice-based-signatures-explained/) such as ML-DSA (NIST FIPS 204) offer fast stateless signatures (2.4 KB signatures plus 1.3 KB public keys) and algebraic structure suited to [hierarchical deterministic (HD) wallets, key aggregation, and threshold signing](https://delvingbitcoin.org/t/post-quantum-hd-wallets-silent-payments-key-aggregation-and-threshold-signatures/1854).
Even as NIST's standardised near-term alternative, developers have held off on lattices for a first upgrade: as Jonas Nick put it on [Bitcoin Rails](https://www.youtube.com/watch?v=o3RNpsprTyE&t=1352s), beyond more conservative assumptions, hash-based schemes are compared to lattices "relatively easy to explain, relatively easy to optimize, relatively easy to implement".

[Isogeny-based schemes](https://conduition.io/cryptography/isogenies-intro/) sit closest feature-wise to ECC (preserving [HD wallets, key tweaking, and silent payments](https://delvingbitcoin.org/t/compact-isogeny-pqc-can-replace-hd-wallets-key-tweaking-silent-payments/2324)) with compact signatures (such as [SQIsign](https://sqisign.org/) at 200 bytes), yet remain much newer and [[carry far less confidence||Not least after [SIKE](https://eprint.iacr.org/2022/975) was [broken classically on a laptop](https://www.quantamagazine.org/post-quantum-cryptography-scheme-is-cracked-on-a-laptop-20220824/) in Round 4 of NIST's process in 2022]].
That limited maturity rules them out for a first upgrade, keeping isogenies strictly a longer-term prospect if their assumptions hold up.

Among hash-based designs, [SHRINCS](https://delvingbitcoin.org/t/shrincs-324-byte-stateful-post-quantum-signatures-with-static-backups/2158) ([draft BIP](https://github.com/SHRINCS/shrincs-bip/blob/main/SHRINCS.md), *Shrunken SPHINCS*) is the leading candidate, combining a compact [[stateful||FXMSS with WOTS+C (548 to 4,619 bytes); tracks a one-time key index, so restoring an older backup risks key reuse and private-key leakage]] path and a [[stateless||Bitcoin-tuned SLH-DSA / SPHINCS+ (5,777 bytes versus 64 bytes for Schnorr); tracks no signing state, keeping static seed backups safe at the cost of much larger signatures]] fallback under one 48-byte public key.
Mikhail Kudinov's November [SHRINCS Security Analysis](https://github.com/SHRINCS/Security-Analysis) ([Delving thread](https://delvingbitcoin.org/t/shrincs-324-byte-stateful-post-quantum-signatures-with-static-backups/2158/23)) puts its security near 122 bits classically with matching quantum query bounds for peer review, while Eigen Labs launched the [shrincspl-us](https://www.yukon.org/shrincspl-us) autoresearch challenge on Yukon to shrink stateless signature size under [[Lean certification||Machine-checked proofs in the Lean 4 proof assistant verifying each submission's correctness, security, and resource bounds]].

Even after SHRINCS tunes parameters away from NIST's SLH-DSA-128s (FIPS 205) defaults to [[shave roughly 2 KB off stateless signatures||But diverging from NIST defaults adds hardware security module (HSM) certification work for custodians]], the fee and blockspace jump is steep.
A stateless SHRINCS input weighs [[roughly 26x||Roughly 1,515 vbytes per stateless SHRINCS input versus 57.5 vbytes for a P2TR key-path input: about 650 stateless inputs per 1M-vbyte block versus over 17,000 P2TR inputs, ignoring outputs]] a `P2TR` key-path input, whereas the smallest stateful input drops to [[roughly 3.6x||Roughly 210 vbytes for the smallest stateful SHRINCS input versus 57.5 vbytes for P2TR]], letting wallets default to safe stateless signing while keeping stateful signing as an opt-in fee saving.
That cost drives the main pushback against starting with hash-based schemes: in a [technical review of Bitcoin's PQ migration](https://www.ledger.com/blog-shrincs-bitcoin-post-quantum-migration), Ledger CTO Charles Guillemet warns that bulky stateless signatures substantially reduce transaction throughput, reopen block-capacity debates, and sacrifice familiar HD derivation and threshold-signing workflows.

Meanwhile, [[Bitcoin Script integration||Covers opcode semantics, sigop accounting, witness weight or potential PQ discounts/extensions, and lifting Tapscript's 520-byte stack element limit to 6,000 bytes]] (compared against current and proposed stack limits in {@fig:pq-signature-sizes}) is being worked out across the draft [SHRINCS Script specification (leaf version `0xC2`)](https://github.com/SHRINCS/shrincs-bip/blob/main/leaf-version-0xC2.mediawiki) and Delving Bitcoin threads on [handling PQ signatures on the stack](https://delvingbitcoin.org/t/handling-pq-signatures-on-the-stack/3128).
Verification cost matters alongside raw byte size: as Greg Sanders [noted in the stack thread](https://delvingbitcoin.org/t/handling-pq-signatures-on-the-stack/3128/8), lifting the stack limit brings denial-of-service (DoS) considerations around restricting how opcodes handle oversized elements, while heavier verification and multi-kilobyte witnesses directly affect block validation CPU time, initial sync, and block propagation.

Alongside consensus work, mainnet experiments have demonstrated [[no-soft-fork PQ Script constructions||Hash checks and transaction-bound hash puzzles built from existing opcodes, needing no consensus change]] from StarkWare's [QSB](https://github.com/avihu28/Quantum-Safe-Bitcoin-Transactions) and [Fireblocks' PQB](https://www.fireblocks.com/blog/post-quantum-bitcoin-pqb-launch) to Espresso Systems' [PQSB](https://github.com/EspressoSystems/PQSB).
They work as proofs of concept or last-resort escape hatches, but off-chain compute grinding, relay or [[security trade-offs||SegWit PQSB fits standard relay at 64 to 95 bits of classical security ([Mononaut's comparison](https://x.com/mononautical/status/2128118860713017712)), while stronger modes require direct miner submission]], and single-use scripts leave a soft fork as the only practical path for everyday wallets.

![Single-signature byte sizes across Bitcoin Schnorr and PQ proposals compared against Tapscript's current 520-byte and proposed 6,000-byte (`0xC2`) stack item limits.](/assets/blog/2026/bitcoin-post-quantum-signatures/pq-signature-sizes.png){#fig:pq-signature-sizes}

### Output types: P2TRv2, P2MR and P2QR

A new output type has to ship alongside the signature scheme, because putting a PQ [[script path||The Merkle-tree fallback in a Taproot output, where spending reveals and executes a specific Bitcoin Script leaf rather than signing with a single key]] leaf inside an existing `P2TR` output protects nothing while its ECC [[key path||Taproot's default single-signature spend using the tweaked internal ECC public key, which bypasses the script tree completely]] remains spendable.
In public, [BIP-360](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki) (`P2MR`) is so far the only candidate with a merged Draft BIP, defining a Pay-to-Merkle-Root output with no key path while inheriting [BIP-342](https://github.com/bitcoin/bips/blob/master/bip-0342.mediawiki) ECC tapscript without specifying a PQ signature scheme itself.

Across the [public PQC output-type discussion](https://delvingbitcoin.org/t/pqc-output-type-discussion/2749), debate centres on three candidates along a spectrum of ECC strictness (compared against `P2TR` in {@fig:pq-output-types}): `P2TRv2` ([Pay-to-Taproot v2](https://delvingbitcoin.org/t/pqc-output-type-discussion/2749#:~:text=P2TRv2)), `P2MR`, and `P2QR` ([Pay-to-Quantum-Resistant](https://delvingbitcoin.org/t/pqc-output-type-discussion/2749#:~:text=P2QR)).
Neither `P2TRv2` nor `P2QR` has a formal BIP draft yet; the 3 December statement commits only to at least one new output type without naming which.

![Structural comparison of current `P2TR` against the three candidate PQ output types (`P2TRv2`, `P2MR`, and `P2QR`).](/assets/blog/2026/bitcoin-post-quantum-signatures/pq-output-types.png){#fig:pq-output-types}

`P2TRv2` optimises for broad everyday adoption by keeping today's cheap key-path spends for single-key wallets, resting on Tim Ruffing's [proof that Taproot stays post-quantum secure as a commitment scheme](https://eprint.iacr.org/2025/1307) once ECC key-path spends are disabled.
That design follows Matt Corallo's [warning on bitcoin-dev](https://groups.google.com/g/bitcoindev/c/JA3kDl8AmQg/m/ZugQSCWFBQAJ) that if only the most quantum-worried users migrate while everyone else stays put, "we've failed".
Because a Taproot tweaked output key hides the script tree's Merkle root, however, consensus cannot enforce at deposit that a `P2TRv2` output actually includes a PQ fallback leaf, creating confiscation risk if wallets omit one and ECC is later disabled (a problem the [tripwire](#tripwire) mechanism below is designed to address).
Low fees alone may not guarantee broad migration, though: `P2TR` itself has seen [limited adoption five years on](https://delvingbitcoin.org/t/pqc-output-type-discussion/2749/12) ([mainnet.observer](https://mainnet.observer/charts/inputs-and-outputs-p2tr/) shows `P2TR` sitting around 7% of daily outputs in November 2026).

`P2MR` removes the key path altogether, which eliminates on-chain key-path exposure at rest and gives script-path and multisig spends a small weight saving over `P2TR`, while making single-key ECC spends noticeably more expensive than `P2TRv2` ([measured in the output-type thread](https://delvingbitcoin.org/t/pqc-output-type-discussion/2749/3)).
Even so, like `P2TRv2`, `P2MR` is still [not a "quantum secure output type" in an absolute sense](https://delvingbitcoin.org/t/pqc-output-type-discussion/2749/22): because BIP-360 leaves ECC versus PQ leaves to each script rather than disabling ECC at consensus (though `P2MR` could still carry a tripwire or [[Miner Lockdown||A proposed hashrate-majority signalling mechanism that disables ECC spending inside new output types without waiting for an attacker to trigger a tripwire point]]), wallets and layers built on top could keep using ECC leaves by default.

`P2QR` closes that gap by disabling all ECC opcodes from deposit, giving long-term holders and large custodians unconditional PQ security without relying on a future soft fork, tripwire, or miner trigger.
The trade-off is immediate cost: because every `P2QR` spend must use a PQ signature from day one, users pay multi-kilobyte fees even while ECC still holds, making it ill-suited for everyday transacting.
That split is the main argument for shipping two output types rather than one (for example, pairing a low-friction option such as `P2TRv2` or `P2MR` with `P2QR` for cold storage), and deciding whether the January drafts ship one type or two remains one of the main open design questions.

### Tripwire

The tripwire ([proposed by Pieter Wuille alongside Miner Lockdown](https://groups.google.com/g/bitcoindev/c/aWYtPLVPZ3U/m/htpzI5r3AgAJ)) is a consensus rule aimed primarily at `P2TRv2` (and optionally `P2MR`'s ECC script leaves, while irrelevant to ECC-free `P2QR`).
As {@fig:pq-tripwire} shows, if a spend of a designated nothing-up-my-sleeve (NUMS) point appears on chain, ECC spending is disabled inside the new output type only, leaving legacy outputs untouched.
The 3 December joint statement does not commit to a tripwire, so whether it ships in the initial soft fork remains open and depends heavily on which output type is selected.

Because consensus cannot inspect the hidden script tree of a `P2TRv2` output at deposit, proponents treat the tripwire primarily as an incentive mechanism: signalling disablement from day one forces wallet authors to include a real PQ branch rather than a stub to prevent claims of surprise confiscation later.
A rational attacker who breaks ECC quietly may prefer covert theft over triggering a tripwire (even with a bounty attached), so the tripwire is not meant to be the sole trigger: it places an [[upper bound||Even if a thief stays covert, any actor who gains an ECC break can permissionlessly spend the NUMS point and disable ECC for everyone]] on how long ECC can stay live in those outputs, which is why Miner Lockdown (hashrate-majority signalling) is proposed alongside it for faster reaction.

Enforcement semantics (whether ECC opcodes fail outright or only when used without a PQ check) and enforcement delay (whether ECC disables on the very next block or after a grace window of blocks) both remain unsettled.
Consensus tripwires differ from early-warning quantum canaries such as [QCAP](https://delvingbitcoin.org/t/qcap-a-bitcoin-native-quantum-canary-alert/2498), which post smaller ECDLP bounties to signal hardware progress without altering consensus rules.

![How a consensus tripwire uses an on-chain spend of a NUMS point to disable ECC spends inside new output types while leaving legacy outputs untouched.](/assets/blog/2026/bitcoin-post-quantum-signatures/pq-tripwire.png){#fig:pq-tripwire}

### Wallets, custody, Layer 2 and education

[BIP-32](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki) public key derivation has no direct equivalent under hash-based keys, so non-consensus proposals such as conduition's [PQ HD wallets with fallback SPHINCS keys](https://groups.google.com/g/bitcoindev/c/5tLKm8RsrZ0) and SHRINCS salt-based derivation are exploring replacements.
Real-world custody also needs broader wallet standards and ecosystem plumbing: new output descriptors, Partially Signed Bitcoin Transaction (PSBT) fields, Miniscript and wallet-policy updates for multisig, and wallet and exchange send-support for new `bech32m` witness versions.
Proposals such as [NAEST](https://delvingbitcoin.org/t/introducing-naest-watch-only-wallets-and-stealth-addresses-for-post-quantum-bitcoin/3139) explore `xpub`-style watch-only viewing keys and stealth addresses, though NAEST requires a separate consensus signature scheme rather than sitting purely at the wallet layer.

Consumer hardware signers are stateless by design: a single recovery seed can be restored onto multiple devices, making stateful key-index tracking hazardous (the same reason Trezor chose stateless SLH-DSA-128 for [Safe 7's quantum-ready bootloader](https://trezor.io/guides/trezor-devices/trezor-safe-7/going-quantum-our-choices-for-trezor-safe-7-s-quantum-readiness)).
Signing speed on constrained devices varies widely: late-November [benchmarks on SeedSigner-class hardware](https://delvingbitcoin.org/t/shrincs-324-byte-stateful-post-quantum-signatures-with-static-backups/2158/24) showed stateless SHRINCS completing in seconds on a Pi Zero or ESP32.
By contrast, Trezor CTO Tomáš Sušánka [reported](https://www.youtube.com/watch?v=sBNhbMqTfEE&t=1432s) that Safe 7's hardware hash accelerator cut stateless signing from roughly 70 seconds to about 20 seconds, workable for a single UTXO but painful when consolidating many inputs.

At the institutional level, [Coinbase's PQ custody playbook](https://foundation.mara.com/articles/inside-coinbases-playbook-for-post-quantum-custody) highlights a different constraint: large custodians rely on multi-party computation (MPC) rather than on-chain multisig so key rotation stays off chain.
Because hash-based schemes lack the algebraic structure MPC needs, Coinbase is researching programmable hardware security modules (HSMs) that hold PQ-encrypted keys to stay agnostic to whichever scheme Bitcoin adopts.
Custodians also face re-keying air-gapped cold vaults, certifying HSM firmware for non-NIST schemes such as SHRINCS, and coordinating deposit-address cutovers, audits, and segregated UTXO sweeps at scale.

Beyond signing devices, wallet migration user experience needs clean tooling: straightforward migration flows into PQ output types, coin selection that spends already-exposed `P2PK`, `P2TR`, and reused outputs first (perhaps per [output exposure classification](https://delvingbitcoin.org/t/standardizing-an-exposure-classification-for-existing-outputs-pre-bip/2866)), and warnings around [harvest-now-decrypt-later privacy risks for publicly posted Silent Payments addresses](https://conduition.io/cryptography/hndl-silent-payments/).

Migrating tens of millions of UTXOs also takes [months of block space](https://arxiv.org/abs/2410.16965) under fee competition, stretching from a 76-day theoretical floor at 100% block utilisation to 305 to 568 days if migration takes a quarter of block space ([Chaincode's Quantum Report](https://chaincode.com/bitcoin-post-quantum.pdf)).

Layer 2 protocols such as Lightning face a redesign across nearly every layer of the stack: as Olaoluwa Osuntokun maps out in [Post Quantum Lightning: Layer by Layer](https://delvingbitcoin.org/t/post-quantum-lightning-layer-by-layer/2479), ECC's algebraic versatility let one curve power signatures, key exchange, MuSig2, per-commitment key tweaking, and compact Sphinx onion routing, whereas post-quantum Lightning has to stitch together multiple primitives with much larger keys, signatures, and onion packets.

At the channel layer, frequent off-chain updates strain stateful signing budgets, multi-kilobyte signatures inflate 2-of-2 force-close weights, and live channels still need interactive closes or splices to migrate.
Even though off-chain surfaces such as peer transport, gossip, invoices, and payment onions can adopt hybrid PQ upgrades ahead of a base-layer soft fork (as prototyped in [PQLN](https://arxiv.org/abs/2609.13781), [Delving thread](https://delvingbitcoin.org/t/pqln-post-quantum-security-for-the-bitcoin-lightning-networks-off-chain-surfaces/2893)), securing channel funding and force-close paths still waits on Layer 1.

Other non-consensus ECC surfaces, such as [BIP-324](https://github.com/bitcoin/bips/blob/master/bip-0324.mediawiki) encrypted peer-to-peer (P2P) transport, carry confidentiality rather than direct coin-theft risk, sitting at lower urgency even as proposals explore [hybrid ML-KEM upgrades](https://groups.google.com/g/bitcoindev/c/n_5WuKVYqwI) and [transport feature negotiation](https://groups.google.com/g/bitcoindev/c/LbTSN08fYlM).
With no central authority to coordinate an upgrade, wallet teams and independent contributors will also have to carry user education without rushing holders into risky backup changes.

## The longer-term questions

These tracks stay separate from the initial opt-in soft fork so unresolved disputes and multi-year research do not hold up shipping a safe destination, even though active proposals exist for each.

### General ECC disablement

General ECC disablement (covering legacy script types) is the [freeze-versus-do-nothing debate](https://blog.lopp.net/bitcoin-quantum-migration-debate/) (making unmigrated coins unspendable via ECC, either temporarily pending recovery or permanently as a burn, versus leaving them spendable), and it remains deeply divided.
Proponents of freezing argue that leaving more than seven million exposed BTC open lets quantum attackers liquidate stolen coins, destabilise markets, and fund sustained chain reorganisations.
Opponents counter that invalidating valid keys confiscates holders' coins and breaks Bitcoin's social contract around immutability and property rights.
Antoine Poinsot captures that tension directly, [warning that either mass theft or coordinated pre-emptive confiscation](https://antoinep.com/posts/quantum_risk_mitigation/) would undermine the reliability that separates Bitcoin from an altcoin.

Merged Draft Informational [BIP-361](https://github.com/bitcoin/bips/blob/master/bip-0361.mediawiki) (*Post Quantum Migration and Legacy Signature Sunset*) maps out a phased sunset following a PQ output type, joined by newer proposals such as [QSAVE](https://groups.google.com/g/bitcoindev/c/5G38b3JL9fA) and [Proof-of-Decay](https://delvingbitcoin.org/t/a-novel-post-quantum-approach-proof-of-decay-cryptographic-half-life-for-unmigrated-dormant-utxos/2970).
With no agreement in sight on whether to freeze legacy coins, near-term soft-fork work focuses on getting as many coins migrated voluntarily as possible.
Others treat a [contentious chain split](https://github.com/presidiobtc/bitcoin-quantum) between a freeze chain and an open chain as likely if an ECC break arrives, examining replay protection and futures markets as mitigations.

### Recovery

Recovery mechanisms would let owners reclaim legacy UTXOs using a secret an attacker cannot derive from an exposed public key (such as a BIP-32 seed or the preimage of a hashed output), either after a legacy freeze disables ECC spends or to [rescue unexposed hashed outputs](https://delvingbitcoin.org/t/post-quantum-recovery-of-hashed-addresses-with-no-confiscatory-risk/2714) without broadcasting a vulnerable ECC signature.
That answers the confiscation objection to a freeze, but forces protocol-level trade-offs: picking winners and losers, leaving some coins unrecoverable, and giving holders a reason to delay migrating.

Public proposals such as conduition's [Dropkick](https://conduition.io/bitcoin/dropkick/), Tadge Dryja's [Lifeboat](https://github.com/adiabat/lifeboat), and Olaoluwa Osuntokun's seed-based [bip32-pq-zkp](https://github.com/roasbeef/bip32-pq-zkp) (surveyed in the [PQ recovery framework thread](https://delvingbitcoin.org/t/post-quantum-recovery-framework/3099)) still leave the big design choices open: whether to anchor proofs in seeds or hashed public keys, whether to use commit-delay-reveal or ZK proofs, and whether ECC is disabled while recovery runs.

### Fork and market dynamics

How miners would behave in a split between a freeze chain and an open chain is also disputed (analysed in threads such as Jameson Lopp's [Quantum Attack Game Theory](https://delvingbitcoin.org/t/quantum-attack-game-theory/2524)): one side argues quantum-equipped miners would favour the open chain to claim dormant coins, while the other argues those dormant jackpots would trigger relentless re-mining and re-orgs on the open chain while the freeze chain advances steadily.

[[Rate-limiting||Capping legacy P2PK outflows per block primarily to dampen mass liquidation shock]] legacy `P2PK` spends via a mechanism such as [Hourglass V2](https://delvingbitcoin.org/t/hourglass-v2-update/2246) has also been discussed to reduce the value at stake in any single block, though throttling still leaves theft possible and can trigger [[RBF fee-bumping wars||Much like the fee-bidding races already [analysed around anyone-can-spend outputs](https://delvingbitcoin.org/t/ephemeral-anchors-and-mevil/383)]] over the remaining slots.
More exploratory game-theoretic proposals, such as Cory Fields's [Quantum Landmines and Vulnerable Coin Auctions](https://groups.google.com/g/bitcoindev/c/ARMwWdWcz9A), would instead require post-break legacy spends to lock matching PQ collateral so owners who planted hidden pre-break ownership proofs can reclaim their coins and slash a thief's bond.

### Future signature and scaling upgrades

If ECC is eventually disabled, relying solely on multi-kilobyte hash-based signatures would cut on-chain throughput sharply.
Longer-term research looks at recovering block capacity and wallet ergonomics once the baseline is live: witness aggregation and ZK proof compression ([output-type thread](https://delvingbitcoin.org/t/pqc-output-type-discussion/2749/9)), alongside compact signature families such as lattices or maturing isogenies.
More radical scaling designs move heavy PQ proofs off chain altogether via [[client-side validation||Recipients verify coin history peer-to-peer rather than full nodes checking it on chain, trading chain bloat for local proof-backup risk and bridge assumptions]]: [Shielded CSV](https://eprint.iacr.org/2025/068) (whose [specification](https://hackmd.io/H7BO61ART0CazAh752K2eQ) lists PQ nullifiers as future work) and [Compact Shielded CSV](https://arxiv.org/abs/2609.32015) reduce on-chain data to short hash commitments, though using them for real BTC still depends on a quantum-safe bridge or peg.

Hash-based extensions are also tackling SHRINCS's limits: Blockstream's [SHRIMPS](https://delvingbitcoin.org/t/shrimps-2-5-kb-post-quantum-signatures-across-multiple-stateful-devices/2355) enables ~2.5 KB stateful signing across multiple devices sharing one static seed, while Localhost Research's [PRAWNS](https://lclhost.org/blog/prawns/) explores Winternitz threshold signatures for custody and multisig.
None are mature enough for a first upgrade; future signature schemes can be added through Tapscript leaf versions or reserved algorithm flags (as in the `0xC2` draft), while witness aggregation and block-capacity changes would take separate soft forks.

## All hands on deck

As Murch put it on [Stacker News](https://stacker.news/items/1625305), "there's a lot of smoke, so I can't rule out a fire".
The January 2027 BIPs are only the opening milestone of a much larger job, and getting it right will take far wider participation across the ecosystem.

Preparing Bitcoin for a post-ECC world spans far more than a single soft fork: cryptography, formal security proofs, consensus review, no-soft-fork fallback experiments, wallet and custody engineering, Layer 2 redesigns, chain-data analysis, and public education.
Because timelines are uncertain and nobody knows upfront which designs will hold up under scrutiny, exploring many avenues in parallel helps: even rough prototypes and unconventional experiments expose real constraints faster than debate alone.
Bitcoin needs as many people and resources pitching in however they can, whether writing or reviewing BIPs, benchmarking hardware, testing software, measuring exposure and fee trade-offs, funding independent work, or communicating clearly through documentation, talks, podcasts, and the media.

For my part, after Adam Zalcman's talk at Bitcoin Research Day and now this week's announcements, I am largely putting my P2P and monitoring work on the backburner to focus on quantum and ECC-break readiness: quantifying exposure and migration trade-offs, repurposing [pq-bitcoin.org](https://pq-bitcoin.org) as an objective, informational resource for a wider audience, and reviewing and testing BIPs and pull requests.

Even if you think an ECC break (quantum or classical) is unlikely anytime soon, the [expected value](https://murmurationstwo.substack.com/p/bitcoin-and-the-quantum-problem-part-47f) still favours doing the work: assign it even a small non-zero probability, and the cost of preparing early is dwarfed by the cost of being wrong.

*Note: much of this post was drafted over November following BRW in Amsterdam, then updated for publication after the 2 December government and industry advisories and the 3 December developer pledge.*

## References

:::collapse{Full reference list (80 entries)}{#references-list}

**December 2026 statements and advisories**

- [Joint Statement on Post-Quantum Signature Prioritization (Delving Bitcoin, 3 December 2026)](https://delvingbitcoin.org/t/joint-statement-on-post-quantum-signature-prioritization/3166)
- [NSA: Advises Immediate Transition to Post-Quantum Cryptography to Protect Nation (2 December 2026)](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)
- [CISA: Joint Statement on Recent Advances in Cryptographic and Cybersecurity Capabilities (2 December 2026)](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities)
- [ONCD: Joint Statement on Recent Advances in Cryptographic and Cybersecurity Capabilities (2 December 2026)](https://www.whitehouse.gov/briefings-statements/2026/12/joint-statement-on-recent-advances-in-cryptographic-and-cybersecurity-capabilities/)
- [Industry joint statement on post-quantum cryptography (Anthropic, 2 December 2026)](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography), with standalone pages from [Amazon](https://aws.amazon.com/blogs/security/accelerating-the-adoption-of-post-quantum-cryptography/), [Cloudflare](https://blog.cloudflare.com/project-quantum-leap/), [Google](https://blog.google/innovation-and-ai/technology/safety-security/post-quantum-cryptography-statement/), and [OpenAI](https://openai.com/index/joint-statement-post-quantum-cryptography/)
- [Filippo Valsorda: What to Make of the NSA Advisory (December 2026)](https://words.filippo.io/nsa-advisory/)
- [Murch: Comment on December 2026 post-quantum warnings (Stacker News)](https://stacker.news/items/1625305)

**Quantum threat and AI-assisted cryptanalysis**

- [Aggarwal, Brennen, Lee, Santha & Tomamichel: Quantum attacks on Bitcoin, and how to protect against them (arXiv:1710.10377, October 2017)](https://arxiv.org/abs/1710.10377)
- [Google Quantum AI: Meet Willow, our state-of-the-art quantum chip (December 2024)](https://blog.google/innovation-and-ai/technology/research/google-willow-quantum-chip/)
- [Google Quantum AI: Securing Elliptic Curve Cryptocurrencies against Quantum Vulnerabilities (arXiv:2603.28846, March 2026)](https://arxiv.org/abs/2603.28846)
- [André Schrottenloher: Optimized Point Addition Circuits for Elliptic Curve Discrete Logarithms (arXiv:2606.02235, June 2026)](https://arxiv.org/abs/2606.02235) and [Craig Gidney: The French have the Quantum Circuits (algassert.com, June 2026)](https://algassert.com/post/2602)
- [Eigen Labs: ECDSA.fail leaderboard](https://ecdsa.fail) and [ECDSA.Fail: Open Autoresearch for Optimizing Elliptic-Curve Point Addition in Shor's Algorithm (arXiv:2609.09582, September 2026)](https://arxiv.org/abs/2609.09582)
- [Anthropic: Discovering cryptographic weaknesses with Claude (July 2026)](https://www.anthropic.com/research/discovering-cryptographic-weaknesses)
- [Anthropic: Formal-math lattice papers (GitHub, November 2026)](https://github.com/anthropics/formal-math/tree/main/lattices) and [announcement (X)](https://x.com/AnthropicAI/status/2127538548119339339)
- [Meta Engineering: Using AI to Expand the Cryptanalytic Frontiers of AEGIS-128L (2 December 2026)](https://engineering.fb.com/2026/12/02/security/using-ai-to-expand-the-cryptanalytic-frontiers-of-aegis-128l/)
- [Castryck & Decru: An efficient key recovery attack on SIDH (IACR ePrint 2022/975)](https://eprint.iacr.org/2022/975) and [Quanta Magazine coverage (August 2022)](https://www.quantamagazine.org/post-quantum-cryptography-scheme-is-cracked-on-a-laptop-20220824/)

**Exposure and migration studies**

- [Project Eleven: Bitcoin Risq List](https://bitcoin-risq-list.projecteleven.com/)
- [Pont, Kearney, Moyler & Perez-Delgado: Downtime Required for Bitcoin Quantum-Safety (arXiv:2410.16965, October 2024)](https://arxiv.org/abs/2410.16965)
- [Chaincode's Quantum Report (Chaincode Labs, May 2025)](https://chaincode.com/bitcoin-post-quantum.pdf)
- [Bitcoin's CRQC Response Playbook (pq-bitcoin.org, September 2025)](https://pq-bitcoin.org/posts/bitcoins-crqc-response)
- [Presidio Bitcoin: Bitcoin's Quantum Readiness: Exposure, Mitigations, and Upgrade Paths (GitHub)](https://github.com/presidiobtc/bitcoin-quantum)

**Proposals, signature schemes and workshops**

- [Quantum Bitcoin Summit (Presidio Bitcoin, July 2025)](https://pbquantum.com/)
- [Localhost Research: Notes from a Post-Quantum Workshop (Stanford, August 2026; posted October 2026)](https://lclhost.org/blog/quantum-workshop-2026/) and [Bitcoin Transcripts archive](https://btctranscripts.com/quantum-workshop/2026-08)
- [Bitcoin Research Day 2026 (Chaincode Labs, Amsterdam, October 2026)](https://brd.chaincode.com/) and [Adam Zalcman's Bitcoin Research Prize acceptance (X, October 2026)](https://x.com/AdamZalcman/status/2116029443760361972)
- [BIP-342: Validation of Taproot Scripts](https://github.com/bitcoin/bips/blob/master/bip-0342.mediawiki)
- [BIP-360: Pay-to-Merkle-Root (P2MR)](https://github.com/bitcoin/bips/blob/master/bip-0360.mediawiki)
- [Tim Ruffing: The Post-Quantum Security of Bitcoin's Taproot as a Commitment Scheme (IACR ePrint 2025/1307, July 2025)](https://eprint.iacr.org/2025/1307)
- [Matt Corallo: In defense of a PQ output type (bitcoin-dev, April 2026)](https://groups.google.com/g/bitcoindev/c/JA3kDl8AmQg/m/ZugQSCWFBQAJ)
- [PQC Output Type Discussion (Delving Bitcoin)](https://delvingbitcoin.org/t/pqc-output-type-discussion/2749)
- [Pieter Wuille: Giving teeth to expected EC disabling: P2XX(-T)(-ML) (bitcoin-dev, June 2026)](https://groups.google.com/g/bitcoindev/c/aWYtPLVPZ3U/m/htpzI5r3AgAJ)
- [QCAP: A Bitcoin-Native Quantum Canary Alert (Delving Bitcoin, May 2026)](https://delvingbitcoin.org/t/qcap-a-bitcoin-native-quantum-canary-alert/2498)
- [SHRINCS: 324-byte stateful post-quantum signatures with static backups (Delving Bitcoin)](https://delvingbitcoin.org/t/shrincs-324-byte-stateful-post-quantum-signatures-with-static-backups/2158)
- [Jonas Nick: SHRIMPS: 2.5 KB post-quantum signatures across multiple stateful devices (Delving Bitcoin, March 2026)](https://delvingbitcoin.org/t/shrimps-2-5-kb-post-quantum-signatures-across-multiple-stateful-devices/2355)
- [Localhost Research: PRAWNS: PRF-Assisted Winternitz N-party Signatures (September 2026)](https://lclhost.org/blog/prawns/)
- [SHRINCS draft BIP (SHRINCS.md, GitHub)](https://github.com/SHRINCS/shrincs-bip/blob/main/SHRINCS.md) and [Script specification (leaf-version-0xC2.mediawiki)](https://github.com/SHRINCS/shrincs-bip/blob/main/leaf-version-0xC2.mediawiki)
- [Mikhail Kudinov: SHRINCS Security Analysis (GitHub, 24 November 2026)](https://github.com/SHRINCS/Security-Analysis) and [Delving Bitcoin announcement](https://delvingbitcoin.org/t/shrincs-324-byte-stateful-post-quantum-signatures-with-static-backups/2158/23)
- [SHRINCS signing benchmarks on SeedSigner-class hardware (Delving Bitcoin, November 2026)](https://delvingbitcoin.org/t/shrincs-324-byte-stateful-post-quantum-signatures-with-static-backups/2158/24)
- [Eigen Labs: shrincspl-us stateless signature challenge (Yukon)](https://www.yukon.org/shrincspl-us)
- [Handling PQ signatures on the stack (Delving Bitcoin)](https://delvingbitcoin.org/t/handling-pq-signatures-on-the-stack/3128)
- [Blockstream Research: Schnorr, But with Vectors: Lattice-based Signatures Explained (May 2026)](https://blog.blockstream.com/schnorr-but-with-vectors-lattice-based-signatures-explained/)
- [Jesse Posner: Post-Quantum HD-Wallets, Silent Payments, Key Aggregation, and Threshold Signatures (Delving Bitcoin, July 2025)](https://delvingbitcoin.org/t/post-quantum-hd-wallets-silent-payments-key-aggregation-and-threshold-signatures/1854)
- [conduition: Bitcoin Devs Should Be Learning Isogeny Cryptography](https://conduition.io/cryptography/isogenies-intro/) and [Delving Bitcoin thread (March 2026)](https://delvingbitcoin.org/t/compact-isogeny-pqc-can-replace-hd-wallets-key-tweaking-silent-payments/2324)
- [SQIsign: Compact Post-Quantum Signatures from Isogenies](https://sqisign.org/)
- [NAEST: Watch-only wallets and stealth addresses for post-quantum Bitcoin (Delving Bitcoin)](https://delvingbitcoin.org/t/introducing-naest-watch-only-wallets-and-stealth-addresses-for-post-quantum-bitcoin/3139)
- [Avihu Levy (StarkWare): Quantum-Safe Bitcoin Transactions (QSB, GitHub, April 2026)](https://github.com/avihu28/Quantum-Safe-Bitcoin-Transactions)
- [Fireblocks: Post-Quantum Bitcoin (PQB) Launch (1 December 2026)](https://www.fireblocks.com/blog/post-quantum-bitcoin-pqb-launch)
- [Espresso Systems: Practical Quantum Safe Bitcoin (PQSB, GitHub, December 2026)](https://github.com/EspressoSystems/PQSB)
- [Mononaut: SegWit PQSB (P2WSH) relay and security comparison (X, 2 December 2026)](https://x.com/mononautical/status/2128118860713017712)
- [Jonas Nick, Liam Eagen & Robin Linus: Shielded CSV: Private and Efficient Client-Side Validation (IACR ePrint 2025/068)](https://eprint.iacr.org/2025/068) and [Shielded CSV protocol specification (October 2026)](https://hackmd.io/H7BO61ART0CazAh752K2eQ)
- [Ilie, Lee, Stewart, Zhu, Jones & Knottenbelt: Compact Shielded CSV: Post-Quantum, Private, Lightweight Client-Side Validation Blockchain (arXiv:2609.32015, September 2026)](https://arxiv.org/abs/2609.32015)

**Wallets, custody, Layer 2 and P2P**

- [BIP-32: Hierarchical Deterministic Wallets](https://github.com/bitcoin/bips/blob/master/bip-0032.mediawiki)
- [conduition: Post-quantum HD wallets with fallback SPHINCS keys (bitcoin-dev)](https://groups.google.com/g/bitcoindev/c/5tLKm8RsrZ0)
- [Standardizing an exposure classification for existing outputs (Delving Bitcoin)](https://delvingbitcoin.org/t/standardizing-an-exposure-classification-for-existing-outputs-pre-bip/2866)
- [conduition: Silent Payments Harvest-Now-Decrypt-Later Attack](https://conduition.io/cryptography/hndl-silent-payments/)
- [Trezor: Going quantum: our choices for Trezor Safe 7's quantum readiness (Trezor Guides)](https://trezor.io/guides/trezor-devices/trezor-safe-7/going-quantum-our-choices-for-trezor-safe-7-s-quantum-readiness)
- [MARA Foundation: Inside Coinbase's Playbook for Post-Quantum Custody (September 2026)](https://foundation.mara.com/articles/inside-coinbases-playbook-for-post-quantum-custody)
- [Olaoluwa Osuntokun: Post Quantum Lightning: Layer by Layer (Delving Bitcoin, May 2026)](https://delvingbitcoin.org/t/post-quantum-lightning-layer-by-layer/2479)
- [Kurt, Beibitkhan, Hanna & Aydeger: PQLN: Post-Quantum Security for the Bitcoin Lightning Network's Off-Chain Surfaces (arXiv:2609.13781, September 2026)](https://arxiv.org/abs/2609.13781) and [Delving Bitcoin thread](https://delvingbitcoin.org/t/pqln-post-quantum-security-for-the-bitcoin-lightning-networks-off-chain-surfaces/2893)
- [BIP-324: Version 2 P2P Encrypted Transport Protocol](https://github.com/bitcoin/bips/blob/master/bip-0324.mediawiki)
- [Olaoluwa Osuntokun: A Post-Quantum Path for BIP 324 (bitcoin-dev, May 2026)](https://groups.google.com/g/bitcoindev/c/n_5WuKVYqwI)
- [Liam Gilligan: Transport Feature Negotiation BIP proposal (bitcoin-dev, November 2026)](https://groups.google.com/g/bitcoindev/c/LbTSN08fYlM)
- [mainnet.observer: P2TR Inputs and Outputs](https://mainnet.observer/charts/inputs-and-outputs-p2tr/)

**Legacy sunset, recovery and game theory**

- [BIP-361: Post Quantum Migration and Legacy Signature Sunset](https://github.com/bitcoin/bips/blob/master/bip-0361.mediawiki)
- [James Tagg: QSAVE for unmigrated coins (bitcoin-dev, November 2026)](https://groups.google.com/g/bitcoindev/c/5G38b3JL9fA)
- [Proof-of-Decay (Cryptographic Half-Life) for Unmigrated Dormant UTXOs (Delving Bitcoin, October 2026)](https://delvingbitcoin.org/t/a-novel-post-quantum-approach-proof-of-decay-cryptographic-half-life-for-unmigrated-dormant-utxos/2970)
- [Post-Quantum Recovery Framework (Delving Bitcoin)](https://delvingbitcoin.org/t/post-quantum-recovery-framework/3099)
- [Shinobi: Post Quantum Recovery Of Hashed Addresses With No Confiscatory Risk (Delving Bitcoin, July 2026)](https://delvingbitcoin.org/t/post-quantum-recovery-of-hashed-addresses-with-no-confiscatory-risk/2714)
- [conduition: Dropkick (minimal commit-reveal quantum rescue protocol)](https://conduition.io/bitcoin/dropkick/)
- [Tadge Dryja: Lifeboat (GitHub)](https://github.com/adiabat/lifeboat)
- [Olaoluwa Osuntokun: bip32-pq-zkp (STARK-based BIP-32 seed recovery proof, GitHub)](https://github.com/roasbeef/bip32-pq-zkp)
- [Jameson Lopp: Quantum Attack Game Theory (Delving Bitcoin)](https://delvingbitcoin.org/t/quantum-attack-game-theory/2524)
- [Hourglass V2 Update (Delving Bitcoin)](https://delvingbitcoin.org/t/hourglass-v2-update/2246)
- [Cory Fields: Quantum Landmines and Vulnerable Coin Auctions (bitcoin-dev, November 2026)](https://groups.google.com/g/bitcoindev/c/ARMwWdWcz9A)
- [Gregory Sanders: Ephemeral Anchors and MEVil (Delving Bitcoin, January 2024)](https://delvingbitcoin.org/t/ephemeral-anchors-and-mevil/383)

**Interviews**

- [Ethan Heilman & Jonas Nick: Post-Quantum Bitcoin Signatures (+ their tradeoffs) (Bitcoin Rails, May 2026)](https://www.youtube.com/watch?v=o3RNpsprTyE&t=1352s)
- [Tomáš Sušánka (Trezor CTO): Post-Quantum Bitcoin's "Stateful Signature Problem" (MARA Foundation, November 2026)](https://www.youtube.com/watch?v=sBNhbMqTfEE&t=1432s)

**Essays and commentary**

- [Antoine Poinsot: Quantum threat: let's not turn Bitcoin into an altcoin (June 2026)](https://antoinep.com/posts/quantum_risk_mitigation/)
- [Charles Guillemet (Ledger CTO): Ledger CTO On SHRINCS & Bitcoin's Post-Quantum Migration (Ledger Blog, September 2026)](https://www.ledger.com/blog-shrincs-bitcoin-post-quantum-migration)
- [Jameson Lopp: Bitcoin's Quantum Migration Debate (September 2026)](https://blog.lopp.net/bitcoin-quantum-migration-debate/)
- [Nic Carter: Bitcoin and the Quantum Problem - Part II: The Quantum Supremacy (Substack, November 2025)](https://murmurationstwo.substack.com/p/bitcoin-and-the-quantum-problem-part-47f)

:::
