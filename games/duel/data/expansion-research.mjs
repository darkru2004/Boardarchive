// Expansion reference descriptors. Runtime values and verification provenance are distinct; unresolved archival evidence is not a rule change.
export default {
  "schema": 1,
  "stage": 13,
  "ready": false,
  "runtimeIntegrated": false,
  "sources": {
    "pantheon": "https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel-pantheon/en/7dpa-rules-en-1624535175WPszB.pdf",
    "agora": "https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel-agora/en/7dag-rules-en-1624535505VDrdL.pdf",
    "faq": "https://www.rprod.com/en/7-wonders-duel/faq",
    "allies": "https://cdn.svc.asmodee.net/production-rprod/storage/games/7-wonders-LOTR/allies/rules/7dume-fp-en01-rules-1759150492Ulyip.pdf",
    "fellowship": "https://cdn.svc.asmodee.net/production-rprod/storage/games/7-wonders-LOTR/allies/helpsheet/7dume-fp-en01-player-aid-fellowship-17629457774Zssu.pdf",
    "sauron": "https://cdn.svc.asmodee.net/production-rprod/storage/games/7-wonders-LOTR/allies/helpsheet/7dume-fp-en01-player-aid-sauron-1762945777Y2rsU.pdf",
    "secondaryA": "https://github.com/koenheltzel/bga-sevenwondersduel/blob/develop/modules/php/Material.php",
    "secondaryB": "https://github.com/MC-freshman/7-Wonders-Duel-game/tree/main/docs/rules",
    "officialWonderArt": "https://cdn.svc.asmodee.net/production-rprod/storage/extensions/7WD-pantheon/duel-pantheon-central-droit-fr-1594921300mbKD0.png",
    "secondaryLayout": "https://github.com/koenheltzel/bga-sevenwondersduel/blob/develop/modules/php/Draftpool.php",
    "secondarySenateSetup": "https://github.com/koenheltzel/bga-sevenwondersduel/blob/develop/modules/php/States/GameSetupTrait.php",
    "conspiracyFaces15": "https://ludopedia.com.br/jogo/7-wonders-duel/imagens/300120",
    "conspiracyFaceCoup": "https://static.lelekan.ua/image/cache/catalog/igri/7-chudes-duel-agora/duel_agora_8s-800x800.jpg",
    "combinedPlayedLayout": "https://note.com/hpiero/n/n9de7d014750f",
    "combinedAge1Image": "https://assets.st-note.com/production/uploads/images/67406797/picture_pc_d1b8a6008b33daa1cac4c9af80dadea6.jpeg?width=1200",
    "combinedAge2Image": "https://assets.st-note.com/production/uploads/images/67407891/picture_pc_e2daecca6ad36f48f2e1d33731eea950.jpeg?width=1200"
  },
  "pantheon": {
    "mythologies": [
      "mesopotamian",
      "phoenician",
      "greek",
      "egyptian",
      "roman"
    ],
    "tokensPerMythology": 2,
    "selectMythologyTokens": 5,
    "offeringDiscounts": [
      2,
      3,
      4
    ],
    "slots": 6,
    "slotCost": [
      [
        3,
        4,
        5,
        6,
        7,
        8
      ],
      [
        8,
        7,
        6,
        5,
        4,
        3
      ]
    ],
    "gateMultiplier": 2,
    "baseLayoutTokenSlots": {
      "1": [
        "r1x-2",
        "r1x2",
        "r3x-4",
        "r3x0",
        "r3x4"
      ],
      "2": [
        "r1x-4",
        "r1x0",
        "r1x4"
      ]
    },
    "divinities": [
      {
        "id": "enki",
        "op": "choose_revealed_progress",
        "myth": "mesopotamian",
        "revealCount": 2
      },
      {
        "id": "ishtar",
        "op": "science",
        "myth": "mesopotamian",
        "symbol": "law"
      },
      {
        "id": "nisaba",
        "op": "copy_enemy_green_symbol",
        "myth": "mesopotamian"
      },
      {
        "id": "astarte",
        "op": "protected_coins_vp",
        "myth": "phoenician",
        "amount": 7
      },
      {
        "id": "baal",
        "op": "steal_card",
        "myth": "phoenician",
        "colors": [
          "brown",
          "grey"
        ]
      },
      {
        "id": "tanit",
        "op": "coins",
        "myth": "phoenician",
        "amount": 12
      },
      {
        "id": "aphrodite",
        "op": "vp",
        "myth": "greek",
        "amount": 9
      },
      {
        "id": "hades",
        "op": "free_discard_build",
        "myth": "greek"
      },
      {
        "id": "zeus",
        "op": "discard_any_draft_take_token",
        "myth": "greek",
        "faqOverridesOldPrint": true
      },
      {
        "id": "anubis",
        "op": "unbuild_wonder",
        "myth": "egyptian",
        "preserveInstant": true
      },
      {
        "id": "isis",
        "op": "free_wonder_from_discard",
        "myth": "egyptian"
      },
      {
        "id": "ra",
        "op": "steal_unbuilt_wonder",
        "myth": "egyptian"
      },
      {
        "id": "mars",
        "op": "shields",
        "myth": "roman",
        "amount": 2
      },
      {
        "id": "minerva",
        "op": "block_military_step",
        "myth": "roman"
      },
      {
        "id": "neptune",
        "op": "discard_then_apply_military_token",
        "myth": "roman"
      }
    ],
    "gate": {
      "id": "gate",
      "op": "choose_top_divinity_free"
    },
    "grandTempleVP": [
      0,
      5,
      12,
      21
    ],
    "grandTemples": [
      {
        "id": "temple-mesopotamian",
        "myth": "mesopotamian",
        "cost": {
          "wood": 3,
          "glass": 1,
          "papyrus": 1
        }
      },
      {
        "id": "temple-phoenician",
        "myth": "phoenician",
        "cost": {
          "wood": 1,
          "stone": 1,
          "glass": 1,
          "papyrus": 2
        }
      },
      {
        "id": "temple-greek",
        "myth": "greek",
        "cost": {
          "stone": 3,
          "glass": 1,
          "papyrus": 1
        }
      },
      {
        "id": "temple-egyptian",
        "myth": "egyptian",
        "cost": {
          "clay": 3,
          "glass": 1,
          "papyrus": 1
        }
      },
      {
        "id": "temple-roman",
        "myth": "roman",
        "cost": {
          "clay": 1,
          "stone": 1,
          "glass": 2,
          "papyrus": 1
        }
      }
    ],
    "wonders": [
      {
        "id": "sanctuary",
        "cost": {
          "papyrus": 1,
          "glass": 1,
          "stone": 2
        },
        "effects": [
          {
            "id": "discount",
            "op": "pantheon_discount",
            "amount": 2
          },
          {
            "id": "replay",
            "op": "extra_turn"
          }
        ],
        "costStatus": "secondary agreement"
      },
      {
        "id": "divine-theater",
        "cost": {
          "papyrus": 2,
          "glass": 1,
          "wood": 2
        },
        "effects": [
          {
            "id": "choose",
            "op": "free_divinity_from_deck"
          },
          {
            "id": "vp",
            "op": "vp",
            "amount": 2
          }
        ],
        "costStatus": "Publisher English Pantheon rulebook printed p5 card image: two papyrus, one glass, two wood."
      }
    ],
    "progress": [
      {
        "id": "mysticism",
        "op": "vp_per_retained_myth_offering",
        "amount": 2
      },
      {
        "id": "poliorcetics",
        "op": "coin_loss_per_military_step",
        "amount": 1
      },
      {
        "id": "engineering",
        "op": "chain_card_for_coin",
        "amount": 1
      }
    ],
    "rules": {
      "stage3GuildsReplaced": true,
      "templesDraw": 3,
      "activationFromAge": 2,
      "activationConsumesDraft": false,
      "keepMythTokenOnFreeTemple": true,
      "offeringDiscountMin": 0,
      "offeringTokensPublic": true,
      "tokenOnRevealBeforeCard": true
    }
  },
  "agora": {
    "senatorCount": 13,
    "politicianCount": 7,
    "conspiratorCount": 6,
    "senatorsByAge": [
      5,
      5,
      3
    ],
    "politicianSectionsCandidate": [
      2,
      3,
      2
    ],
    "politicianSectionsStatus": "Accepted digital reference: BGA Material.php IDs 74–75 left, 76–78 center, 79–80 right, 81–86 conspirators. Official rulebook confirms seven politicians in three sections and six conspirators. Full physical seven-card spread still unverified.",
    "layoutRows": [
      [
        3,
        4,
        5,
        6,
        7
      ],
      [
        7,
        6,
        5,
        4,
        3
      ],
      [
        2,
        3,
        4,
        5,
        4,
        3,
        2
      ]
    ],
    "firstRowFaceUp": true,
    "senate": {
      "chamberVP": [
        1,
        2,
        3,
        3,
        2,
        1
      ],
      "initialDecreeFaceUp": [
        true,
        false,
        true,
        false,
        true,
        false
      ],
      "influencePerSeat": 12,
      "sections": [
        [
          0,
          1
        ],
        [
          2,
          3
        ],
        [
          4,
          5
        ]
      ],
      "adjacency": [
        [
          0,
          1
        ],
        [
          1,
          2
        ],
        [
          2,
          3
        ],
        [
          3,
          4
        ],
        [
          4,
          5
        ]
      ],
      "blueThresholds": [
        0,
        2,
        4
      ],
      "actions": [
        1,
        2,
        3
      ],
      "supremacy": 6,
      "visibilityStatus": "Printed Agora rulebook pp4,6: board symbols determine visibility; secondary A confirms chambers 1,3,5 face up."
    },
    "conspiracies": [
      {
        "id": "extortion",
        "op": "steal_unbuilt_wonder",
        "then": [
          "move_influence"
        ]
      },
      {
        "id": "blackmail",
        "op": "steal_half_coins_ceil",
        "then": [
          "move_influence"
        ]
      },
      {
        "id": "expropriation",
        "op": "discard_enemy_card",
        "color": "blue",
        "then": [
          "move_influence"
        ]
      },
      {
        "id": "swindle",
        "op": "discard_enemy_card",
        "color": "yellow",
        "then": [
          "move_influence"
        ]
      },
      {
        "id": "obscurantism",
        "op": "lock_progress"
      },
      {
        "id": "coup",
        "op": "shields",
        "amount": 2
      },
      {
        "id": "property-fraud",
        "op": "free_last_row_non_senator",
        "row": 0
      },
      {
        "id": "treason",
        "op": "free_setup_omission",
        "cumulative": true
      },
      {
        "id": "political-maneuver",
        "op": "influence_sequence",
        "sequence": [
          "place",
          "remove_enemy",
          "move"
        ]
      },
      {
        "id": "espionage",
        "op": "choose_unused_progress"
      },
      {
        "id": "turn-of-events",
        "op": "discard_available",
        "max": 2,
        "then": [
          "move_influence"
        ]
      },
      {
        "id": "embezzlement",
        "op": "coins_by_influence_both"
      },
      {
        "id": "foreclosure",
        "op": "steal_card",
        "colors": [
          "brown",
          "grey"
        ]
      },
      {
        "id": "coercion",
        "op": "swap_same_color",
        "colors": [
          "blue",
          "green"
        ],
        "then": [
          "move_influence"
        ],
        "noExchangeFallback": "place_influence",
        "thenStatus": "Physical Coercion face (Portuguese Coerção) confirms exchange followed by move; official FAQ confirms place instead when exchange impossible."
      },
      {
        "id": "insider-influence",
        "op": "relocate_decree",
        "then": [
          "move_influence"
        ]
      },
      {
        "id": "sabotage",
        "op": "destroy_built_wonder",
        "preserveInstant": true
      }
    ],
    "conspiracyMappingStatus": "All sixteen named faces cross-checked: Portuguese 15-card photograph plus English Coup product photograph; official rulebook pp17–19 decodes icons; FAQ governs exceptions. Current sixteen mappings unchanged. Property Fraud uses original far/top row, not all available cards.",
    "decrees": [
      {
        "id": "discount-yellow",
        "op": "ignore_cost_symbol",
        "color": "yellow",
        "amount": 1
      },
      {
        "id": "discount-red",
        "op": "ignore_cost_symbol",
        "color": "red",
        "amount": 1
      },
      {
        "id": "discount-green",
        "op": "ignore_cost_symbol",
        "color": "green",
        "amount": 1
      },
      {
        "id": "wonder-discount",
        "op": "discount_wonder",
        "amount": 1
      },
      {
        "id": "income-blue",
        "op": "coins_per_either_build",
        "color": "blue",
        "amount": "age"
      },
      {
        "id": "income-green",
        "op": "coins_per_either_build",
        "color": "green",
        "amount": "age"
      },
      {
        "id": "income-yellow",
        "op": "coins_per_either_build",
        "color": "yellow",
        "amount": "age"
      },
      {
        "id": "income-red",
        "op": "coins_per_either_build",
        "color": "red",
        "amount": "age"
      },
      {
        "id": "income-wonder",
        "op": "coins_per_either_wonder",
        "amount": "age"
      },
      {
        "id": "trade-brown",
        "op": "trade_discount",
        "color": "brown",
        "amount": 1,
        "min": 1
      },
      {
        "id": "trade-grey",
        "op": "trade_discount",
        "color": "grey",
        "amount": 1,
        "min": 1
      },
      {
        "id": "senate-blue",
        "op": "senate_blue_bonus",
        "amount": 2
      },
      {
        "id": "shield",
        "op": "reversible_military",
        "amount": 1
      },
      {
        "id": "discard-income",
        "op": "discard_bonus",
        "amount": 2
      },
      {
        "id": "borrow-chain",
        "op": "enemy_chain"
      },
      {
        "id": "conspirator-replay",
        "op": "extra_turn_on_conspirator"
      }
    ],
    "wonders": [
      {
        "id": "curia-julia",
        "cost": {
          "wood": 1,
          "clay": 1,
          "stone": 1,
          "glass": 1,
          "papyrus": 1
        },
        "onSelect": [
          "conspire"
        ],
        "onBuild": [
          "trigger_unprepared_optional",
          "coins_6",
          "extra_turn"
        ]
      },
      {
        "id": "knossos",
        "cost": {
          "glass": 2,
          "clay": 1,
          "wood": 1,
          "stone": 1
        },
        "onSelect": [
          "place_influence"
        ],
        "onBuild": [
          "place_influence",
          "move_influence_optional",
          "vp_3"
        ],
        "costStatus": "Verified from publisher English Agora rulebook printed p5 card illustration; secondary A agrees."
      }
    ],
    "progress": [
      {
        "id": "corruption",
        "op": "free_senators"
      },
      {
        "id": "organized-crime",
        "op": "keep_both_conspiracies"
      }
    ],
    "militaryTokens": [
      {
        "threshold": 3,
        "effects": [
          "place_influence"
        ]
      },
      {
        "threshold": 6,
        "effects": [
          "remove_enemy_influence",
          "move_influence"
        ]
      }
    ],
    "rules": {
      "senatorCost": "owned_senators",
      "decreesDraw": 6,
      "prepareUsesDraftCard": true,
      "triggerAtTurnStart": true,
      "normalTriggerLimit": 1,
      "curiaException": true,
      "strictMajority": true,
      "influencePlacementAndMovementOptional": true,
      "stolenWonderDoesNotRepeatSetupEffect": true,
      "destroyedWonderDoesNotRestoreEighth": true,
      "treasonChoicePrivate": true,
      "espionageChoicePrivate": true,
      "lockUnusedProgressPrivate": true
    }
  },
  "combined": {
    "turnOrder": [
      "optional_conspiracy",
      "draft_action_or_pantheon"
    ],
    "tokenSlots": {
      "1": [
        "r1x-1",
        "r1x3",
        "r3x-5",
        "r3x-1",
        "r3x5"
      ],
      "2": [
        "r1x-5",
        "r1x-1",
        "r1x5"
      ]
    },
    "ready": false,
    "remaining": [
      "Original physical player aid image for archival authenticity (runtime layout corroborated by BGA screenshots).",
      "Original physical seven-politician spread for archival authenticity (2/3/2 corroborated by BGA source).",
      "Regression: Anubis/Sabotage preserve instant effects; Coercion snake removal, paired science ordering and simultaneous science tie; temple chains interact with decrees."
    ],
    "tokenSlotsStatus": "Cross-checked BGA Draftpool.php indices against actual BGA match screenshots (note.com, Age I and Age II). Age I row 2 positions 2,4; row 4 positions 1,3,6. Age II row 2 positions 1,3,6. Physical aid card itself not located.",
    "faqCases": {
      "coercionSciencePairOrder": "active_then_other",
      "coercionBothSixScience": "tie",
      "coercionBrokenPairKeepProgress": true,
      "coercionTakingSnakeCardDiscardsSnake": true,
      "grandTempleCountsAsChain": true,
      "turnOfEventsCollectEveryRevealedToken": true
    }
  },
  "allies": {
    "ruleStatus": "Rechecked official rules and eight illustrated aid pages; all 14 enter/exit effect descriptions and three chapter token positions agree.",
    "factionDraw": 3,
    "startingPower": 1,
    "powerSupply": 8,
    "powerPerChapter": 2,
    "enterCost": 1,
    "exitCost": 2,
    "maxCallsPerTurn": 1,
    "callBeforeOrAfterNormalAction": true,
    "originalVictoryConditions": true,
    "tokenSlots": {
      "1": [
        "r1x-2",
        "r1x2"
      ],
      "2": [
        "r1x-2",
        "r1x2"
      ],
      "3": [
        "r3x-2",
        "r3x2"
      ]
    },
    "fellowship": [
      {
        "id": "tom-bombadil",
        "enter": [
          {
            "op": "delay_nazgul",
            "amount": 1
          }
        ],
        "exit": [
          {
            "op": "delay_nazgul",
            "amount": 2
          }
        ]
      },
      {
        "id": "goldberry",
        "enter": [
          {
            "op": "coins",
            "amount": 3
          }
        ],
        "exit": [
          {
            "op": "coins",
            "amount": 5
          },
          {
            "op": "enemy_coin_loss",
            "amount": 2
          }
        ]
      },
      {
        "id": "elrond",
        "enter": [
          {
            "op": "top_alliance",
            "races": [
              "dwarves",
              "humans",
              "elves",
              "hobbits"
            ]
          }
        ],
        "exit": [
          {
            "op": "top_alliance",
            "races": [
              "wizards",
              "ents"
            ]
          }
        ]
      },
      {
        "id": "arwen",
        "enter": [
          {
            "op": "random_discard_build_free",
            "chooseChapter": true
          }
        ],
        "exit": [
          {
            "op": "choose_discard_build_free"
          }
        ]
      },
      {
        "id": "boromir",
        "enter": [
          {
            "op": "remove_enemy_unit",
            "amount": 1
          }
        ],
        "exit": [
          {
            "op": "remove_all_enemy_units_one_region"
          }
        ]
      },
      {
        "id": "lobelia-sackville-baggins",
        "enter": [
          {
            "op": "deploy",
            "amount": 1
          },
          {
            "op": "move",
            "amount": 1
          }
        ],
        "exit": [
          {
            "op": "deploy_split",
            "amount": 2
          },
          {
            "op": "move",
            "amount": 2
          }
        ]
      },
      {
        "id": "faramir",
        "enter": [
          {
            "op": "discard_available_no_coins",
            "amount": 1
          }
        ],
        "exit": [
          {
            "op": "discard_available_no_coins",
            "amount": 2,
            "sequentialReveal": true
          }
        ]
      }
    ],
    "sauron": [
      {
        "id": "witch-king",
        "enter": [
          {
            "op": "choose_ring_or_deploy",
            "amount": 1
          }
        ],
        "exit": [
          {
            "op": "ring_advance",
            "amount": 1
          },
          {
            "op": "deploy",
            "amount": 1
          }
        ]
      },
      {
        "id": "shelob",
        "enter": [
          {
            "op": "lock_enemy_alliance_stack",
            "persistent": true,
            "persistentUntil": "end_of_game"
          }
        ],
        "exit": [
          {
            "op": "discard_enemy_alliance"
          }
        ]
      },
      {
        "id": "uruk-hai-chief",
        "enter": [
          {
            "op": "lock_enemy_landmark"
          }
        ],
        "exit": [
          {
            "op": "free_landmark"
          }
        ]
      },
      {
        "id": "balrog",
        "enter": [
          {
            "op": "block_enemy_edge"
          }
        ],
        "exit": [
          {
            "op": "block_enemy_edge",
            "useSpentPowerTokens": 1
          },
          {
            "op": "remove_enemy_unit_each_edge_endpoint",
            "amount": 1
          }
        ]
      },
      {
        "id": "warg",
        "enter": [
          {
            "op": "force_random_enemy_ally_reveal_no_enter"
          }
        ],
        "exit": [
          {
            "op": "copy_enemy_active_ally_exit",
            "keepEnemyCard": true
          }
        ]
      },
      {
        "id": "cave-troll",
        "enter": [
          {
            "op": "discard_enemy_grey"
          }
        ],
        "exit": [
          {
            "op": "steal_enemy_grey"
          }
        ]
      },
      {
        "id": "grima",
        "enter": [
          {
            "op": "force_enemy_draft_card",
            "allowed": [
              "build",
              "discard"
            ]
          }
        ],
        "exit": [
          {
            "op": "force_enemy_draft_card",
            "allowed": [
              "discard"
            ]
          }
        ],
        "notes": {
          "victimMayCallAlly": true,
          "discardCoins": "current_chapter",
          "humanAllianceMultiplierAllowed": true
        }
      }
    ],
    "remaining": [
      "Clarify Warg copying token-placement exits and persistent marker lifetime with official FAQ or rule ruling; cover Grima stale selection, forced discard, chapter transition and ally-use allowance in tests."
    ]
  },
  "verification": {
    "date": "2026-12-08",
    "status": "Seven expansion data cross-checked; physical authenticity limits and separate Allies research retained; existing runtime values unchanged.",
    "remaining": [
      "Original combined physical player aid (runtime positions corroborated)",
      "Original physical politician multiplicities (digital reference accepted)",
      "Original base-game component authenticity gate",
      "Allies edge-case execution tests"
    ]
  }
};
