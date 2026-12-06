// DUEL PROJECT stage 1; rules data, not art JSON.
export default {
  "gameId": "7-wonders-duel",
  "edition": "base",
  "ready": false,
  "cards": [
    {
      "id": "lumber-yard",
      "name": "Lumber Yard",
      "stage": 1,
      "color": "brown",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "wood",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "logging-camp",
      "name": "Logging Camp",
      "stage": 1,
      "color": "brown",
      "cost": {
        "coins": 1,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "wood",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "clay-pool",
      "name": "Clay Pool",
      "stage": 1,
      "color": "brown",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "clay",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "clay-pit",
      "name": "Clay Pit",
      "stage": 1,
      "color": "brown",
      "cost": {
        "coins": 1,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "clay",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "quarry",
      "name": "Quarry",
      "stage": 1,
      "color": "brown",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "stone",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "stone-pit",
      "name": "Stone Pit",
      "stage": 1,
      "color": "brown",
      "cost": {
        "coins": 1,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "stone",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "glassworks",
      "name": "Glassworks",
      "stage": 1,
      "color": "grey",
      "cost": {
        "coins": 1,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "glass",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "press",
      "name": "Press",
      "stage": 1,
      "color": "grey",
      "cost": {
        "coins": 1,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "papyrus",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "guard-tower",
      "name": "Guard Tower",
      "stage": 1,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "shields",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "stable",
      "name": "Stable",
      "stage": 1,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 1
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "garrison",
      "name": "Garrison",
      "stage": 1,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 1
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "palisade",
      "name": "Palisade",
      "stage": 1,
      "color": "red",
      "cost": {
        "coins": 2,
        "resources": {}
      },
      "effects": [
        {
          "op": "shields",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "workshop",
      "name": "Workshop",
      "stage": 1,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "triangle"
        },
        {
          "op": "vp",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "apothecary",
      "name": "Apothecary",
      "stage": 1,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "wheel"
        },
        {
          "op": "vp",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "scriptorium",
      "name": "Scriptorium",
      "stage": 1,
      "color": "green",
      "cost": {
        "coins": 2,
        "resources": {}
      },
      "effects": [
        {
          "op": "science",
          "symbol": "quill"
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "pharmacist",
      "name": "Pharmacist",
      "stage": 1,
      "color": "green",
      "cost": {
        "coins": 2,
        "resources": {}
      },
      "effects": [
        {
          "op": "science",
          "symbol": "mortar"
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "stone-reserve",
      "name": "Stone Reserve",
      "stage": 1,
      "color": "yellow",
      "cost": {
        "coins": 3,
        "resources": {}
      },
      "effects": [
        {
          "op": "trade_discount",
          "resources": [
            "stone"
          ],
          "price": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "clay-reserve",
      "name": "Clay Reserve",
      "stage": 1,
      "color": "yellow",
      "cost": {
        "coins": 3,
        "resources": {}
      },
      "effects": [
        {
          "op": "trade_discount",
          "resources": [
            "clay"
          ],
          "price": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "wood-reserve",
      "name": "Wood Reserve",
      "stage": 1,
      "color": "yellow",
      "cost": {
        "coins": 3,
        "resources": {}
      },
      "effects": [
        {
          "op": "trade_discount",
          "resources": [
            "wood"
          ],
          "price": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "tavern",
      "name": "Tavern",
      "stage": 1,
      "color": "yellow",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "coins",
          "amount": 4
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "theater",
      "name": "Theater",
      "stage": 1,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "altar",
      "name": "Altar",
      "stage": 1,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "baths",
      "name": "Baths",
      "stage": 1,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 1
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "sawmill",
      "name": "Sawmill",
      "stage": 2,
      "color": "brown",
      "cost": {
        "coins": 2,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "wood",
          "amount": 2
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "brickyard",
      "name": "Brickyard",
      "stage": 2,
      "color": "brown",
      "cost": {
        "coins": 2,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "clay",
          "amount": 2
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "shelf-quarry",
      "name": "Shelf Quarry",
      "stage": 2,
      "color": "brown",
      "cost": {
        "coins": 2,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "stone",
          "amount": 2
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "glassblower",
      "name": "Glassblower",
      "stage": 2,
      "color": "grey",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "glass",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "drying-room",
      "name": "Drying Room",
      "stage": 2,
      "color": "grey",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "produce",
          "resource": "papyrus",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "walls",
      "name": "Walls",
      "stage": 2,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 2
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 2
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "horse-breeders",
      "name": "Horse Breeders",
      "stage": 2,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 1,
          "wood": 1
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 1
        }
      ],
      "chainFrom": "stable",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "barracks",
      "name": "Barracks",
      "stage": 2,
      "color": "red",
      "cost": {
        "coins": 3,
        "resources": {}
      },
      "effects": [
        {
          "op": "shields",
          "amount": 1
        }
      ],
      "chainFrom": "garrison",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "archery-range",
      "name": "Archery Range",
      "stage": 2,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 1,
          "wood": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 2
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "parade-ground",
      "name": "Parade Ground",
      "stage": 2,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 2
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "library",
      "name": "Library",
      "stage": 2,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 1,
          "wood": 1,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "quill"
        },
        {
          "op": "vp",
          "amount": 2
        }
      ],
      "chainFrom": "scriptorium",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "dispensary",
      "name": "Dispensary",
      "stage": 2,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2,
          "stone": 1
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "mortar"
        },
        {
          "op": "vp",
          "amount": 2
        }
      ],
      "chainFrom": "pharmacist",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "school",
      "name": "School",
      "stage": 2,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 1,
          "papyrus": 2
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "wheel"
        },
        {
          "op": "vp",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "laboratory",
      "name": "Laboratory",
      "stage": 2,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 1,
          "glass": 2
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "triangle"
        },
        {
          "op": "vp",
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "forum",
      "name": "Forum",
      "stage": 2,
      "color": "yellow",
      "cost": {
        "coins": 3,
        "resources": {
          "clay": 1
        }
      },
      "effects": [
        {
          "op": "produce_choice",
          "resources": [
            "glass",
            "papyrus"
          ],
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "caravansery",
      "name": "Caravansery",
      "stage": 2,
      "color": "yellow",
      "cost": {
        "coins": 2,
        "resources": {
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "produce_choice",
          "resources": [
            "wood",
            "clay",
            "stone"
          ],
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "customs-house",
      "name": "Customs House",
      "stage": 2,
      "color": "yellow",
      "cost": {
        "coins": 4,
        "resources": {}
      },
      "effects": [
        {
          "op": "trade_discount",
          "resources": [
            "papyrus",
            "glass"
          ],
          "price": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "brewery",
      "name": "Brewery",
      "stage": 2,
      "color": "yellow",
      "cost": {
        "coins": 0,
        "resources": {}
      },
      "effects": [
        {
          "op": "coins",
          "amount": 6
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "courthouse",
      "name": "Courthouse",
      "stage": 2,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 2,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 5
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "statue",
      "name": "Statue",
      "stage": 2,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 4
        }
      ],
      "chainFrom": "theater",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "temple",
      "name": "Temple",
      "stage": 2,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 4
        }
      ],
      "chainFrom": "altar",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "aqueduct",
      "name": "Aqueduct",
      "stage": 2,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 3
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 5
        }
      ],
      "chainFrom": "baths",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "rostrum",
      "name": "Rostrum",
      "stage": 2,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 1,
          "wood": 1
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 4
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "arsenal",
      "name": "Arsenal",
      "stage": 3,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 3,
          "wood": 2
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "pretorium",
      "name": "Pretorium",
      "stage": 3,
      "color": "red",
      "cost": {
        "coins": 8,
        "resources": {}
      },
      "effects": [
        {
          "op": "shields",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "fortifications",
      "name": "Fortifications",
      "stage": 3,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 2,
          "clay": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 2
        }
      ],
      "chainFrom": "palisade",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "siege-workshop",
      "name": "Siege Workshop",
      "stage": 3,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 3,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 2
        }
      ],
      "chainFrom": "archery-range",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "circus",
      "name": "Circus",
      "stage": 3,
      "color": "red",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2,
          "stone": 2
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 2
        }
      ],
      "chainFrom": "parade-ground",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "academy",
      "name": "Academy",
      "stage": 3,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 1,
          "wood": 1,
          "glass": 2
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "sundial"
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "study",
      "name": "Study",
      "stage": 3,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 2,
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "sundial"
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "university",
      "name": "University",
      "stage": 3,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 1,
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "globe"
        },
        {
          "op": "vp",
          "amount": 2
        }
      ],
      "chainFrom": "school",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "observatory",
      "name": "Observatory",
      "stage": 3,
      "color": "green",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 1,
          "papyrus": 2
        }
      },
      "effects": [
        {
          "op": "science",
          "symbol": "globe"
        },
        {
          "op": "vp",
          "amount": 2
        }
      ],
      "chainFrom": "laboratory",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "chamber-of-commerce",
      "name": "Chamber of Commerce",
      "stage": 3,
      "color": "yellow",
      "cost": {
        "coins": 0,
        "resources": {
          "papyrus": 2
        }
      },
      "effects": [
        {
          "op": "coins_per_own",
          "category": "grey",
          "amount": 3
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "port",
      "name": "Port",
      "stage": 3,
      "color": "yellow",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 1,
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "coins_per_own",
          "category": "brown",
          "amount": 2
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "armory",
      "name": "Armory",
      "stage": 3,
      "color": "yellow",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 2,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "coins_per_own",
          "category": "red",
          "amount": 1
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "lighthouse",
      "name": "Lighthouse",
      "stage": 3,
      "color": "yellow",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "coins_per_own",
          "category": "yellow",
          "amount": 1
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": "tavern",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "arena",
      "name": "Arena",
      "stage": 3,
      "color": "yellow",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 1,
          "stone": 1,
          "wood": 1
        }
      },
      "effects": [
        {
          "op": "coins_per_own",
          "category": "wonder",
          "amount": 2
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "chainFrom": "brewery",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "palace",
      "name": "Palace",
      "stage": 3,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 1,
          "stone": 1,
          "wood": 1,
          "glass": 2
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 7
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "town-hall",
      "name": "Town Hall",
      "stage": 3,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 3,
          "wood": 2
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 7
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "obelisk",
      "name": "Obelisk",
      "stage": 3,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 2,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 5
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19"
    },
    {
      "id": "gardens",
      "name": "Gardens",
      "stage": 3,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2,
          "wood": 2
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 6
        }
      ],
      "chainFrom": "statue",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "pantheon",
      "name": "Pantheon",
      "stage": 3,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 1,
          "wood": 1,
          "papyrus": 2
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 6
        }
      ],
      "chainFrom": "temple",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "senate",
      "name": "Senate",
      "stage": 3,
      "color": "blue",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2,
          "stone": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 5
        }
      ],
      "chainFrom": "rostrum",
      "source": "7du-rules pp18-19"
    },
    {
      "id": "merchants-guild",
      "name": "Merchants Guild",
      "stage": 3,
      "color": "purple",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 1,
          "wood": 1,
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "coins_per_max_city",
          "categories": [
            "yellow"
          ],
          "amount": 1
        },
        {
          "op": "vp_per_max_city",
          "categories": [
            "yellow"
          ],
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19",
      "guild": true
    },
    {
      "id": "shipowners-guild",
      "name": "Shipowners Guild",
      "stage": 3,
      "color": "purple",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 1,
          "stone": 1,
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "coins_per_max_city",
          "categories": [
            "brown",
            "grey"
          ],
          "amount": 1
        },
        {
          "op": "vp_per_max_city",
          "categories": [
            "brown",
            "grey"
          ],
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19",
      "guild": true
    },
    {
      "id": "magistrates-guild",
      "name": "Magistrates Guild",
      "stage": 3,
      "color": "purple",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 2,
          "clay": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "coins_per_max_city",
          "categories": [
            "blue"
          ],
          "amount": 1
        },
        {
          "op": "vp_per_max_city",
          "categories": [
            "blue"
          ],
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19",
      "guild": true
    },
    {
      "id": "scientists-guild",
      "name": "Scientists Guild",
      "stage": 3,
      "color": "purple",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2,
          "wood": 2
        }
      },
      "effects": [
        {
          "op": "coins_per_max_city",
          "categories": [
            "green"
          ],
          "amount": 1
        },
        {
          "op": "vp_per_max_city",
          "categories": [
            "green"
          ],
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19",
      "guild": true
    },
    {
      "id": "tacticians-guild",
      "name": "Tacticians Guild",
      "stage": 3,
      "color": "purple",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 2,
          "clay": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "coins_per_max_city",
          "categories": [
            "red"
          ],
          "amount": 1
        },
        {
          "op": "vp_per_max_city",
          "categories": [
            "red"
          ],
          "amount": 1
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19",
      "guild": true
    },
    {
      "id": "builders-guild",
      "name": "Builders Guild",
      "stage": 3,
      "color": "purple",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 2,
          "clay": 1,
          "wood": 1,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "vp_per_max_city",
          "categories": [
            "wonder"
          ],
          "amount": 2
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19",
      "guild": true
    },
    {
      "id": "moneylenders-guild",
      "name": "Moneylenders Guild",
      "stage": 3,
      "color": "purple",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 2,
          "wood": 2
        }
      },
      "effects": [
        {
          "op": "vp_richest_city",
          "divisor": 3
        }
      ],
      "chainFrom": null,
      "source": "7du-rules pp18-19",
      "guild": true
    }
  ],
  "wonders": [
    {
      "id": "appian-way",
      "name": "Appian Way",
      "cost": {
        "coins": 0,
        "resources": {
          "papyrus": 1,
          "clay": 2,
          "stone": 2
        }
      },
      "effects": [
        {
          "op": "coins",
          "amount": 3
        },
        {
          "op": "opponent_loses_coins",
          "amount": 3
        },
        {
          "op": "extra_turn"
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "circus-maximus",
      "name": "Circus Maximus",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 2,
          "wood": 1,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "destroy_enemy_card",
          "color": "grey"
        },
        {
          "op": "shields",
          "amount": 1
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "colossus",
      "name": "Colossus",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 3,
          "glass": 1
        }
      },
      "effects": [
        {
          "op": "shields",
          "amount": 2
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "great-library",
      "name": "Great Library",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 3,
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "choose_unused_progress",
          "draw": 3,
          "privateChoice": true
        },
        {
          "op": "vp",
          "amount": 4
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "great-lighthouse",
      "name": "Great Lighthouse",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 1,
          "stone": 1,
          "papyrus": 2
        }
      },
      "effects": [
        {
          "op": "produce_choice",
          "resources": [
            "wood",
            "clay",
            "stone"
          ],
          "amount": 1
        },
        {
          "op": "vp",
          "amount": 4
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "hanging-gardens",
      "name": "Hanging Gardens",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 2,
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "coins",
          "amount": 6
        },
        {
          "op": "extra_turn"
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "mausoleum",
      "name": "Mausoleum",
      "cost": {
        "coins": 0,
        "resources": {
          "clay": 2,
          "glass": 2,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "build_discard_free"
        },
        {
          "op": "vp",
          "amount": 2
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "piraeus",
      "name": "Piraeus",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 2,
          "stone": 1,
          "clay": 1
        }
      },
      "effects": [
        {
          "op": "produce_choice",
          "resources": [
            "glass",
            "papyrus"
          ],
          "amount": 1
        },
        {
          "op": "extra_turn"
        },
        {
          "op": "vp",
          "amount": 2
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "pyramids",
      "name": "Pyramids",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 3,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "vp",
          "amount": 9
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "sphinx",
      "name": "Sphinx",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 1,
          "clay": 1,
          "glass": 2
        }
      },
      "effects": [
        {
          "op": "extra_turn"
        },
        {
          "op": "vp",
          "amount": 6
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "statue-of-zeus",
      "name": "Statue of Zeus",
      "cost": {
        "coins": 0,
        "resources": {
          "stone": 1,
          "wood": 1,
          "clay": 1,
          "papyrus": 2
        }
      },
      "effects": [
        {
          "op": "destroy_enemy_card",
          "color": "brown"
        },
        {
          "op": "shields",
          "amount": 1
        },
        {
          "op": "vp",
          "amount": 3
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    },
    {
      "id": "temple-of-artemis",
      "name": "Temple of Artemis",
      "cost": {
        "coins": 0,
        "resources": {
          "wood": 1,
          "stone": 1,
          "glass": 1,
          "papyrus": 1
        }
      },
      "effects": [
        {
          "op": "coins",
          "amount": 12
        },
        {
          "op": "extra_turn"
        }
      ],
      "costSource": "secondary physical-copy transcription; original component check pending",
      "effectSource": "7du-rules p17"
    }
  ],
  "progressTokens": [
    {
      "id": "agriculture",
      "effects": [
        {
          "op": "coins",
          "amount": 6
        },
        {
          "op": "vp",
          "amount": 4
        }
      ]
    },
    {
      "id": "architecture",
      "effects": [
        {
          "op": "discount_resources",
          "target": "wonder",
          "amount": 2
        }
      ]
    },
    {
      "id": "economy",
      "effects": [
        {
          "op": "receive_opponent_trade"
        }
      ]
    },
    {
      "id": "law",
      "effects": [
        {
          "op": "science",
          "symbol": "law"
        }
      ]
    },
    {
      "id": "masonry",
      "effects": [
        {
          "op": "discount_resources",
          "target": "blue",
          "amount": 2
        }
      ]
    },
    {
      "id": "mathematics",
      "effects": [
        {
          "op": "vp_per_progress",
          "amount": 3
        }
      ]
    },
    {
      "id": "philosophy",
      "effects": [
        {
          "op": "vp",
          "amount": 7
        }
      ]
    },
    {
      "id": "strategy",
      "effects": [
        {
          "op": "bonus_shield",
          "target": "red",
          "amount": 1
        }
      ]
    },
    {
      "id": "theology",
      "effects": [
        {
          "op": "wonder_extra_turn"
        }
      ]
    },
    {
      "id": "urbanism",
      "effects": [
        {
          "op": "coins",
          "amount": 6
        },
        {
          "op": "coins_on_chain",
          "amount": 4
        }
      ]
    }
  ],
  "resources": [
    "wood",
    "clay",
    "stone",
    "glass",
    "papyrus"
  ],
  "setup": {
    "coinsPerPlayer": 7,
    "progressDisplay": 5,
    "wonderDraftBatches": 2,
    "wonderDraftBatchSize": 4,
    "wonderLimit": 7,
    "discardPerAge": 3,
    "guildsInAge3": 3
  },
  "military": {
    "min": -9,
    "max": 9,
    "start": 0,
    "lootThresholds": [
      3,
      6
    ],
    "lootAmounts": [
      2,
      5
    ],
    "scoreThresholds": [
      1,
      3,
      6
    ],
    "scoreValues": [
      2,
      5,
      10
    ]
  },
  "sources": [
    "https://cdn.svc.asmodee.net/production-rprod/storage/downloads/games/7wonders-duel/en/7du-rules-us-15990558193s5I6.pdf",
    "https://github.com/JrCrespi/AI-7-Wonders-Duel/blob/main/data/wonders.json",
    "https://www.rprod.com/en/7-wonders-duel/faq"
  ],
  "rules": {
    "tradeBase": 2,
    "tradeSurcharge": "opponent_brown_grey_production_only",
    "discardReward": "2_plus_own_yellow_count",
    "wonderConsumesDraftCard": true,
    "scienceWinDistinct": 6,
    "sciencePairProgressOptional": true,
    "nextAgeChooser": "weaker_military_or_last_active_if_center",
    "civilianTie": "blue_card_vp_then_shared",
    "treasuryVpDivisor": 3,
    "setupDiscardRecoverable": false,
    "guildCountBasis": "max_of_single_city_combined_category_count",
    "wonderExtraTurnDoesNotStackWithTheology": true
  }
};
