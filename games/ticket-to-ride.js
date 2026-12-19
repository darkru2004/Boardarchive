import {BoardDrag} from '../src/board-drag.js';
import {mountBoardMap} from '../src/board-space-map.js';
// Destination ticket data only. No card artwork. Provisional IDs and city labels; map IDs must be aligned.
// Original US 2004 scores, Europe Stockholm–Wien corrected to 11. First Journey US has no printed point values.
// Missing decks deliberately empty. Do not enable incomplete maps.
const TTR_DESTINATION_DATA = {
  "usa-2004": {
    "expectedCount": 30,
    "complete": true,
    "verification": "multiple_sources_not_full_physical_card_audit",
    "sources": [
      "https://ticket-to-ride.fandom.com/wiki/List_of_Ticket_to_Ride_Destination_Tickets",
      "https://boardgames.stackexchange.com/questions/8637/where-can-i-find-an-exhaustive-inventory-of-cards-in-ticket-to-ride/8639",
      "https://steamcommunity.com/sharedfiles/filedetails/?id=119122071"
    ],
    "tickets": [
      {
        "id": "usa-2004-t001",
        "fromCity": "Boston",
        "toCity": "Miami",
        "points": 12,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t002",
        "fromCity": "Calgary",
        "toCity": "Phoenix",
        "points": 13,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t003",
        "fromCity": "Calgary",
        "toCity": "Salt Lake City",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t004",
        "fromCity": "Chicago",
        "toCity": "New Orleans",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t005",
        "fromCity": "Chicago",
        "toCity": "Santa Fe",
        "points": 9,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t006",
        "fromCity": "Dallas",
        "toCity": "New York",
        "points": 11,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t007",
        "fromCity": "Denver",
        "toCity": "El Paso",
        "points": 4,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t008",
        "fromCity": "Denver",
        "toCity": "Pittsburgh",
        "points": 11,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t009",
        "fromCity": "Duluth",
        "toCity": "El Paso",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t010",
        "fromCity": "Duluth",
        "toCity": "Houston",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t011",
        "fromCity": "Helena",
        "toCity": "Los Angeles",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t012",
        "fromCity": "Kansas City",
        "toCity": "Houston",
        "points": 5,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t013",
        "fromCity": "Los Angeles",
        "toCity": "Chicago",
        "points": 16,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t014",
        "fromCity": "Los Angeles",
        "toCity": "Miami",
        "points": 20,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t015",
        "fromCity": "Los Angeles",
        "toCity": "New York",
        "points": 21,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t016",
        "fromCity": "Montréal",
        "toCity": "Atlanta",
        "points": 9,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t017",
        "fromCity": "Montréal",
        "toCity": "New Orleans",
        "points": 13,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t018",
        "fromCity": "New York",
        "toCity": "Atlanta",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t019",
        "fromCity": "Portland",
        "toCity": "Nashville",
        "points": 17,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t020",
        "fromCity": "Portland",
        "toCity": "Phoenix",
        "points": 11,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t021",
        "fromCity": "San Francisco",
        "toCity": "Atlanta",
        "points": 17,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t022",
        "fromCity": "Sault St. Marie",
        "toCity": "Nashville",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t023",
        "fromCity": "Sault St. Marie",
        "toCity": "Oklahoma City",
        "points": 9,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t024",
        "fromCity": "Seattle",
        "toCity": "Los Angeles",
        "points": 9,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t025",
        "fromCity": "Seattle",
        "toCity": "New York",
        "points": 22,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t026",
        "fromCity": "Toronto",
        "toCity": "Miami",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t027",
        "fromCity": "Vancouver",
        "toCity": "Montréal",
        "points": 20,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t028",
        "fromCity": "Vancouver",
        "toCity": "Santa Fe",
        "points": 13,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t029",
        "fromCity": "Winnipeg",
        "toCity": "Houston",
        "points": 12,
        "kind": "regular"
      },
      {
        "id": "usa-2004-t030",
        "fromCity": "Winnipeg",
        "toCity": "Little Rock",
        "points": 11,
        "kind": "regular"
      }
    ]
  },
  "europe-2005": {
    "expectedCount": 46,
    "complete": true,
    "verification": "multiple_sources_not_full_physical_card_audit",
    "sources": [
      "https://www.ebay.co.uk/itm/306131542664",
      "https://www.supercheats.com/ticket-to-ride/wiki/europe-game-map-master-routes-list",
      "https://docs.rs/ticket2ride/latest/src/ticket2ride/lib.rs.html",
      "https://www.daysofwonder.com/game/ticket-to-ride-europe/"
    ],
    "tickets": [
      {
        "id": "europe-2005-t001",
        "fromCity": "Amsterdam",
        "toCity": "Pamplona",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t002",
        "fromCity": "Amsterdam",
        "toCity": "Wilno",
        "points": 12,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t003",
        "fromCity": "Angora",
        "toCity": "Kharkov",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t004",
        "fromCity": "Athina",
        "toCity": "Angora",
        "points": 5,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t005",
        "fromCity": "Athina",
        "toCity": "Wilno",
        "points": 11,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t006",
        "fromCity": "Barcelona",
        "toCity": "Bruxelles",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t007",
        "fromCity": "Barcelona",
        "toCity": "München",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t008",
        "fromCity": "Berlin",
        "toCity": "Bucuresti",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t009",
        "fromCity": "Berlin",
        "toCity": "Moskva",
        "points": 12,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t010",
        "fromCity": "Berlin",
        "toCity": "Roma",
        "points": 9,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t011",
        "fromCity": "Brest",
        "toCity": "Marseille",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t012",
        "fromCity": "Brest",
        "toCity": "Petrograd",
        "points": 20,
        "kind": "long"
      },
      {
        "id": "europe-2005-t013",
        "fromCity": "Brest",
        "toCity": "Venezia",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t014",
        "fromCity": "Bruxelles",
        "toCity": "Danzig",
        "points": 9,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t015",
        "fromCity": "Budapest",
        "toCity": "Sofia",
        "points": 5,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t016",
        "fromCity": "Cadiz",
        "toCity": "Stockholm",
        "points": 21,
        "kind": "long"
      },
      {
        "id": "europe-2005-t017",
        "fromCity": "Edinburgh",
        "toCity": "Athina",
        "points": 21,
        "kind": "long"
      },
      {
        "id": "europe-2005-t018",
        "fromCity": "Edinburgh",
        "toCity": "Paris",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t019",
        "fromCity": "Essen",
        "toCity": "Kyiv",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t020",
        "fromCity": "Frankfurt",
        "toCity": "København",
        "points": 5,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t021",
        "fromCity": "Frankfurt",
        "toCity": "Smolensk",
        "points": 13,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t022",
        "fromCity": "København",
        "toCity": "Erzurum",
        "points": 21,
        "kind": "long"
      },
      {
        "id": "europe-2005-t023",
        "fromCity": "Kyiv",
        "toCity": "Petrograd",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t024",
        "fromCity": "Kyiv",
        "toCity": "Sochi",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t025",
        "fromCity": "Lisboa",
        "toCity": "Danzig",
        "points": 20,
        "kind": "long"
      },
      {
        "id": "europe-2005-t026",
        "fromCity": "London",
        "toCity": "Berlin",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t027",
        "fromCity": "London",
        "toCity": "Wien",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t028",
        "fromCity": "Madrid",
        "toCity": "Dieppe",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t029",
        "fromCity": "Madrid",
        "toCity": "Zürich",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t030",
        "fromCity": "Marseille",
        "toCity": "Essen",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t031",
        "fromCity": "Palermo",
        "toCity": "Constantinople",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t032",
        "fromCity": "Palermo",
        "toCity": "Moskva",
        "points": 20,
        "kind": "long"
      },
      {
        "id": "europe-2005-t033",
        "fromCity": "Paris",
        "toCity": "Wien",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t034",
        "fromCity": "Paris",
        "toCity": "Zagrab",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t035",
        "fromCity": "Riga",
        "toCity": "Bucuresti",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t036",
        "fromCity": "Roma",
        "toCity": "Smyrna",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t037",
        "fromCity": "Rostov",
        "toCity": "Erzurum",
        "points": 5,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t038",
        "fromCity": "Sarajevo",
        "toCity": "Sevastopol",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t039",
        "fromCity": "Smolensk",
        "toCity": "Rostov",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t040",
        "fromCity": "Sofia",
        "toCity": "Smyrna",
        "points": 5,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t041",
        "fromCity": "Stockholm",
        "toCity": "Wien",
        "points": 11,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t042",
        "fromCity": "Venezia",
        "toCity": "Constantinople",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t043",
        "fromCity": "Warszawa",
        "toCity": "Smolensk",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t044",
        "fromCity": "Zagrab",
        "toCity": "Brindisi",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t045",
        "fromCity": "Zürich",
        "toCity": "Brindisi",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "europe-2005-t046",
        "fromCity": "Zürich",
        "toCity": "Budapest",
        "points": 6,
        "kind": "regular"
      }
    ]
  },
  "nordic-2007": {
    "expectedCount": 46,
    "complete": true,
    "verification": "multiple_sources_not_full_physical_card_audit",
    "sources": [
      "https://boardgames.stackexchange.com/questions/42496/is-there-a-list-of-routecards-for-ticket-to-ride-nordic-countries",
      "https://www.daysofwonder.com/game/ticket-to-ride-nordic-countries/",
      "https://ticket-to-ride.fandom.com/wiki/List_of_Nordic_Countries_Destination_Tickets"
    ],
    "tickets": [
      {
        "id": "nordic-2007-t001",
        "fromCity": "København",
        "toCity": "Murmansk",
        "points": 24,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t002",
        "fromCity": "Oslo",
        "toCity": "Honningsvåg",
        "points": 21,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t003",
        "fromCity": "København",
        "toCity": "Narvik",
        "points": 18,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t004",
        "fromCity": "Stavanger",
        "toCity": "Rovaniemi",
        "points": 18,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t005",
        "fromCity": "Bergen",
        "toCity": "Tornio",
        "points": 17,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t006",
        "fromCity": "Stockholm",
        "toCity": "Tromsø",
        "points": 17,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t007",
        "fromCity": "Bergen",
        "toCity": "Narvik",
        "points": 16,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t008",
        "fromCity": "København",
        "toCity": "Oulu",
        "points": 14,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t009",
        "fromCity": "Helsinki",
        "toCity": "Kirkenes",
        "points": 13,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t010",
        "fromCity": "Narvik",
        "toCity": "Tallinn",
        "points": 13,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t011",
        "fromCity": "Göteborg",
        "toCity": "Oulu",
        "points": 12,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t012",
        "fromCity": "Helsinki",
        "toCity": "Bergen",
        "points": 12,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t013",
        "fromCity": "Kristiansand",
        "toCity": "Mo i Rana",
        "points": 12,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t014",
        "fromCity": "Narvik",
        "toCity": "Murmansk",
        "points": 12,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t015",
        "fromCity": "Norrköping",
        "toCity": "Boden",
        "points": 11,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t016",
        "fromCity": "Tromsø",
        "toCity": "Vaasa",
        "points": 11,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t017",
        "fromCity": "Ålborg",
        "toCity": "Umeå",
        "points": 11,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t018",
        "fromCity": "Helsinki",
        "toCity": "Kiruna",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t019",
        "fromCity": "Helsinki",
        "toCity": "København",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t020",
        "fromCity": "Oslo",
        "toCity": "Mo i Rana",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t021",
        "fromCity": "Stockholm",
        "toCity": "Kajaani",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t022",
        "fromCity": "Tampere",
        "toCity": "Kristiansand",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t023",
        "fromCity": "Turku",
        "toCity": "Trondheim",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t024",
        "fromCity": "Örebro",
        "toCity": "Kuopio",
        "points": 10,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t025",
        "fromCity": "Oslo",
        "toCity": "Vaasa",
        "points": 9,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t026",
        "fromCity": "Bergen",
        "toCity": "København",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t027",
        "fromCity": "Helsinki",
        "toCity": "Östersund",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t028",
        "fromCity": "Oslo",
        "toCity": "Helsinki",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t029",
        "fromCity": "Stavanger",
        "toCity": "Karlskrona",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t030",
        "fromCity": "Stockholm",
        "toCity": "Bergen",
        "points": 8,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t031",
        "fromCity": "Bergen",
        "toCity": "Trondheim",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t032",
        "fromCity": "Göteborg",
        "toCity": "Turku",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t033",
        "fromCity": "Stockholm",
        "toCity": "Imatra",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t034",
        "fromCity": "Stockholm",
        "toCity": "Umeå",
        "points": 7,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t035",
        "fromCity": "Göteborg",
        "toCity": "Åndalsnes",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t036",
        "fromCity": "Stockholm",
        "toCity": "København",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t037",
        "fromCity": "Sundsvall",
        "toCity": "Lahti",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t038",
        "fromCity": "Tampere",
        "toCity": "Boden",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t039",
        "fromCity": "Tornio",
        "toCity": "Imatra",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t040",
        "fromCity": "Århus",
        "toCity": "Lillehammer",
        "points": 6,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t041",
        "fromCity": "Helsinki",
        "toCity": "Lieksa",
        "points": 5,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t042",
        "fromCity": "Ålborg",
        "toCity": "Norrköping",
        "points": 5,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t043",
        "fromCity": "Oslo",
        "toCity": "København",
        "points": 4,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t044",
        "fromCity": "Oslo",
        "toCity": "Stavanger",
        "points": 4,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t045",
        "fromCity": "Oslo",
        "toCity": "Stockholm",
        "points": 4,
        "kind": "regular"
      },
      {
        "id": "nordic-2007-t046",
        "fromCity": "Tampere",
        "toCity": "Tallinn",
        "points": 3,
        "kind": "regular"
      }
    ]
  },
  "first-journey-us": {
    "expectedCount": 32,
    "complete": true,
    "verification": "single_full_list_count_checked",
    "sources": [
      "https://www.ebay.com/itm/225579442803",
      "https://www.daysofwonder.com/game/ticket-to-ride-my-first-journey/"
    ],
    "tickets": [
      {
        "id": "first-journey-us-t001",
        "fromCity": "Winnipeg",
        "toCity": "Montreal",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t002",
        "fromCity": "Winnipeg",
        "toCity": "New York",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t003",
        "fromCity": "Kansas City",
        "toCity": "Miami",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t004",
        "fromCity": "Chicago",
        "toCity": "Albuquerque",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t005",
        "fromCity": "Chicago",
        "toCity": "Miami",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t006",
        "fromCity": "Chicago",
        "toCity": "New Orleans",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t007",
        "fromCity": "Denver",
        "toCity": "New Orleans",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t008",
        "fromCity": "Denver",
        "toCity": "Los Angeles",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t009",
        "fromCity": "Denver",
        "toCity": "San Francisco",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t010",
        "fromCity": "Seattle",
        "toCity": "Los Angeles",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t011",
        "fromCity": "Seattle",
        "toCity": "Winnipeg",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t012",
        "fromCity": "Seattle",
        "toCity": "Albuquerque",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t013",
        "fromCity": "Seattle",
        "toCity": "Denver",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t014",
        "fromCity": "Salt Lake City",
        "toCity": "Dallas",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t015",
        "fromCity": "Los Angeles",
        "toCity": "Dallas",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t016",
        "fromCity": "Dallas",
        "toCity": "Miami",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t017",
        "fromCity": "Calgary",
        "toCity": "Chicago",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t018",
        "fromCity": "Calgary",
        "toCity": "Los Angeles",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t019",
        "fromCity": "Calgary",
        "toCity": "San Francisco",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t020",
        "fromCity": "Duluth",
        "toCity": "Washington",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t021",
        "fromCity": "Duluth",
        "toCity": "Salt Lake City",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t022",
        "fromCity": "Duluth",
        "toCity": "Albuquerque",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t023",
        "fromCity": "Montreal",
        "toCity": "Atlanta",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t024",
        "fromCity": "Montreal",
        "toCity": "Kansas City",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t025",
        "fromCity": "Helena",
        "toCity": "Chicago",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t026",
        "fromCity": "Helena",
        "toCity": "Kansas City",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t027",
        "fromCity": "New York",
        "toCity": "Miami",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t028",
        "fromCity": "New York",
        "toCity": "Atlanta",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t029",
        "fromCity": "New York",
        "toCity": "Dallas",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t030",
        "fromCity": "New York",
        "toCity": "New Orleans",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t031",
        "fromCity": "Washington",
        "toCity": "New Orleans",
        "points": null,
        "kind": "completion"
      },
      {
        "id": "first-journey-us-t032",
        "fromCity": "Washington",
        "toCity": "Kansas City",
        "points": null,
        "kind": "completion"
      }
    ]
  },
  "london-2019": {
    "expectedCount": 20,
    "complete": false,
    "verification": "missing",
    "sources": [
      "https://www.daysofwonder.com/game/ticket-to-ride-london/"
    ],
    "tickets": []
  },
  "japan-2019": {
    "expectedCount": 54,
    "complete": false,
    "verification": "missing",
    "sources": [
      "https://www.daysofwonder.com/game/ticket-to-ride-japan/",
      "https://boardgamegeek.com/wiki/page/Ticket_to_Ride_series"
    ],
    "tickets": []
  }
};

const TTR_COLORS=['black','yellow','red','green','orange','purple','blue','white'];
const TTR_CITY_ROWS=`van|Vancouver|65|45
sea|Seattle|70|100
por|Portland|55|155
sf|San Francisco|42|330
los|Los Angeles|85|425
cal|Calgary|205|54
hel|Helena|228|155
sal|Salt Lake City|190|270
las|Las Vegas|137|365
pho|Phoenix|208|410
win|Winnipeg|370|53
dul|Duluth|430|142
oma|Omaha|416|247
den|Denver|305|285
kan|Kansas City|432|305
okl|Oklahoma City|425|370
sant|Santa Fe|302|365
elp|El Paso|305|451
dal|Dallas|454|439
hou|Houston|480|503
sau|Sault Ste Marie|555|106
chi|Chicago|535|226
stl|Saint Louis|520|310
lit|Little Rock|520|394
no|New Orleans|580|491
tor|Toronto|640|153
pit|Pittsburgh|655|244
nas|Nashville|598|355
atl|Atlanta|662|413
mon|Montreal|743|75
bos|Boston|823|134
ny|New York|776|199
was|Washington|749|272
ral|Raleigh|738|337
cha|Charleston|743|421
mia|Miami|736|524`;
// Route facts transcribed from rkdarst/board-game-networks, united-states.yaml.
const TTR_ROUTE_ROWS=`van sea 1 xx
sea por 1 xx
por sf 5 gp
sf los 3 yp
van cal 3 x
sea cal 4 x
sea hel 6 y
por sal 6 b
sf sal 5 ow
los las 2 x
los pho 3 x
los elp 6 k
cal win 6 w
cal hel 4 x
sal hel 3 p
sal den 3 ry
las sal 3 o
pho den 5 w
pho sant 3 x
pho elp 3 x
hel win 4 b
hel dul 6 o
hel oma 5 r
hel den 4 g
sant den 2 x
elp sant 2 x
win sau 6 x
win dul 4 k
oma dul 2 xx
oma chi 4 b
oma kan 1 xx
den oma 4 p
den kan 4 ko
den okl 4 r
sant okl 3 b
elp okl 5 y
elp dal 4 r
elp hou 6 x
dul sau 3 x
dul tor 6 p
dul chi 3 r
kan stl 2 bp
okl kan 2 xx
okl lit 2 x
okl dal 2 xx
dal lit 2 x
dal hou 1 xx
hou no 2 x
sau mon 5 k
sau tor 2 x
chi tor 4 w
chi pit 3 ok
stl chi 2 gw
stl pit 5 g
stl nas 2 x
lit stl 2 x
lit nas 3 w
lit no 3 g
tor mon 3 x
tor pit 2 x
pit ny 2 wg
pit was 2 x
pit ral 2 x
nas pit 4 y
nas ral 3 k
nas atl 1 x
no atl 4 yo
no mia 6 r
mon bos 2 xx
mon ny 3 b
atl ral 2 xx
atl cha 2 x
atl mia 5 b
bos ny 2 yr
ny was 2 ok
was ral 2 xx
ral cha 1 x
cha mia 4 p`;
const TTR_CITY_NAMES=Object.fromEntries(TTR_CITY_ROWS.split('\n').map(s=>{const [id,name,x,y]=s.split('|');return [id,{id,name,x:+x,y:+y}]}));
const colorMap={k:'black',y:'yellow',r:'red',g:'green',o:'orange',p:'purple',b:'blue',w:'white',x:'gray'};
const TTR_ROUTES=TTR_ROUTE_ROWS.split('\n').flatMap(s=>{let [a,b,n,cs]=s.split(' ');return [...cs].map((c,i)=>({id:`${a}-${b}-${i}`,a,b,length:+n,color:colorMap[c],group:[a,b].sort().join('-'),lane:i,lanes:cs.length}))});
const normTTR=s=>s.normalize('NFD').toLowerCase().replace(/[^a-z]/g,'').replace('saint','st').replace('saultstmarie','saultstemarie');
const TTR_MAPS={};
const TTR_TICKETS=TTR_DESTINATION_DATA;
const cityByName=Object.fromEntries(Object.values(TTR_CITY_NAMES).map(c=>[normTTR(c.name),c.id]));
TTR_MAPS['usa-2004']={id:'usa-2004',name:'미국 · 2004',cities:TTR_CITY_NAMES,routes:TTR_ROUTES,tickets:TTR_TICKETS['usa-2004'].tickets.map(t=>({...t,a:cityByName[normTTR(t.fromCity)],b:cityByName[normTTR(t.toCity)]})),rules:{minPlayers:2,maxPlayers:5,trains:45,startCards:4,initialDraw:3,initialKeep:2,ticketDraw:3,ticketKeep:1,faceCount:5,wildCount:14,colorCount:12,doubleMin:4,endTrains:2,longestBonus:10,routePoints:[0,1,2,4,7,10,15]}};
// Europe 2005 graph transcribed from rkdarst/board-game-networks europe.yaml.
// Coordinates are schematic, not a reproduction of the printed board.
const EU_ROWS=`edi|Edinburgh|80|63
lon|London|105|170
die|Dieppe|145|222
bre|Brest|62|268
par|Paris|184|272
pam|Pamplona|116|362
mad|Madrid|90|435
lis|Lisboa|30|461
cad|Cádiz|86|517
bar|Barcelona|178|444
ams|Amsterdam|235|152
bru|Bruxelles|230|213
ess|Essen|310|180
fra|Frankfurt|315|265
muc|München|365|310
zur|Zürich|285|338
mar|Marseille|237|408
ven|Venezia|382|367
rom|Roma|370|443
bri|Brindisi|437|483
pal|Palermo|371|529
sto|Stockholm|452|39
kob|København|379|110
ber|Berlin|424|205
wie|Wien|453|308
bud|Budapest|518|337
zag|Zagrab|454|378
sar|Sarajevo|514|423
sof|Sofia|590|444
ath|Athína|551|526
rig|Riga|570|92
dan|Danzig|509|166
wil|Wilno|610|160
war|Warszawa|530|246
buc|Bucuresti|625|376
con|Constantinople|670|456
ang|Angora|761|467
smy|Smyrna|670|526
pet|Petrograd|691|38
mos|Moskva|825|121
smo|Smolensk|705|181
kyi|Kyiv|682|280
kha|Kharkov|784|297
ros|Rostov|823|357
sev|Sevastopol|711|390
soc|Sochi|838|423
erz|Erzurum|835|513`;
const EU_EDGES=`edi lon 4 ok
lon ams 2 x 2
lon die 2 xx 1
die bre 2 o
die bru 2 g
die par 1 p
bre par 3 k
bre pam 4 p
par bru 2 yr
par fra 3 wo
par zur 3 x 0 1
par mar 4 x
par pam 4 bg
pam mar 4 r
pam bar 2 x 0 1
pam mad 3 kw 0 1
mad lis 3 p
lis cad 2 b
cad mad 3 o
mad bar 2 y
bar mar 4 x
ams ess 3 y
ams fra 2 w
ams bru 1 k
bru fra 2 b
ess kob 3 xx 1
ess ber 2 b
ess fra 2 g
fra ber 3 kr
fra muc 2 p
muc wie 3 o
muc ven 2 b 0 1
muc zur 2 y 0 1
zur ven 2 g 0 1
zur mar 2 p 0 1
mar rom 4 x 0 1
ven zag 2 x
ven rom 2 k
rom bri 2 w
rom pal 4 x 1
bri ath 4 x 1
bri pal 3 x 1
pal smy 6 x 2
sto pet 8 x 0 1
sto kob 3 yw
ber dan 4 x
ber war 4 py
ber wie 3 g
wie war 4 b
wie bud 1 rw
wie zag 2 g
bud kyi 6 x 0 1
bud buc 4 x 0 1
bud sar 3 p
bud zag 2 o
zag sar 3 r
sar sof 2 x 0 1
sar ath 4 g
sof buc 2 x 0 1
sof con 3 b
sof ath 3 p
ath smy 2 x 1
rig pet 4 x
rig wil 4 g
rig dan 3 k
dan war 2 x
wil pet 4 b
wil smo 3 y
wil kyi 2 x
wil war 3 r
war kyi 4 x
buc kyi 4 x
buc sev 4 w
buc con 3 y
con sev 4 x 2
con ang 2 x 0 1
con smy 2 x 0 1
ang erz 3 k
ang smy 3 o 0 1
pet mos 4 w
mos kha 4 x
mos smo 2 o
smo kyi 3 r
kyi kha 4 x
kha ros 2 g
ros soc 2 x
ros sev 4 x
sev soc 2 x 1
sev erz 4 x 2
soc erz 3 r 0 1`;
const euCities=Object.fromEntries(EU_ROWS.split('\n').map(s=>{let [id,name,x,y]=s.split('|');return [id,{id,name,x:+x,y:+y}]}));
const euRoutes=EU_EDGES.split('\n').flatMap(s=>{let [a,b,n,cs,f=0,t=0]=s.split(' ');return [...cs].map((c,i)=>({id:`${a}-${b}-${i}`,a,b,length:+n,color:colorMap[c],group:[a,b].sort().join('-'),lane:i,lanes:cs.length,ferry:+f,tunnel:!!+t}))});
const euNames=Object.fromEntries(Object.values(euCities).map(c=>[normTTR(c.name),c.id]));
TTR_MAPS['europe-2005']={id:'europe-2005',name:'유럽 · 2005',cities:euCities,routes:euRoutes,tickets:TTR_TICKETS['europe-2005'].tickets.map(t=>({...t,a:euNames[normTTR(t.fromCity)],b:euNames[normTTR(t.toCity)]})),rules:{...TTR_MAPS['usa-2004'].rules,initialDraw:4,longInitial:1,discardInitial:true,stations:3,stationBonus:4,routePoints:[0,1,2,4,7,10,15,0,21]}};
// Nordic 2007: manually transcribed from board photos; schematic coordinates.
const NO_ROWS=`hon|Honningsvåg|390|30
kir|Kirkenes|480|72
mur|Murmansk|650|55
tro|Tromsø|300|150
nar|Narvik|225|230
kiru|Kiruna|300|248
rov|Rovaniemi|490|235
bod|Boden|405|310
tor|Tornio|480|310
oul|Oulu|530|375
kaj|Kajaani|640|365
lie|Lieksa|705|405
kuo|Kuopio|665|475
ima|Imatra|705|555
moi|Mo i Rana|175|370
ume|Umeå|440|450
vaa|Vaasa|520|495
ost|Östersund|310|550
sun|Sundsvall|425|580
trd|Trondheim|170|600
and|Åndalsnes|85|665
lil|Lillehammer|190|760
ber|Bergen|50|815
sta|Stavanger|55|915
kri|Kristiansand|160|935
osl|Oslo|230|830
ore|Örebro|345|795
got|Göteborg|310|930
sto|Stockholm|480|785
nor|Norrköping|465|880
kar|Karlskrona|490|1050
alb|Ålborg|190|1035
aar|Århus|225|1110
kob|København|350|1120
tam|Tampere|600|590
lah|Lahti|675|605
tur|Turku|600|685
hel|Helsinki|690|695
tal|Tallinn|720|775`;
// endpoint, length, lane colors, ferry symbols, tunnel flag, independent lanes flag
const NO_EDGES=`hon kir 2 g
hon tro 5 p
tro nar 3 y
kir mur 2 x
kir rov 5 b
nar kiru 1 p 0 1
nar moi 4 o
kiru bod 3 ok 0 1
bod tor 1 g
rov tor 1 r
rov oul 2 o
tor oul 1 x
mur lie 9 x
oul kaj 2 y
kaj lie 1 b
kaj kuo 2 g
lie kuo 1 k
oul kuo 3 x
oul vaa 3 k
kuo vaa 3 x
kuo ima 2 p
kuo lah 3 w
ima lah 2 y
ima hel 3 r
moi trd 5 rg 0 0 1
bod ume 3 rw
ume vaa 1 x 1
ume sun 3 py
vaa sun 3 b 1
vaa tam 2 p
trd ost 2 k
ost sun 2 g
trd and 2 x 1
trd lil 3 o 0 1
and lil 2 y 0 1
and ber 5 k 1
lil osl 2 p 0 1
ber osl 4 br 0 1
ber sta 2 p 1
sta kri 2 g 0 1
sta kri 3 o 1 0 1
kri osl 2 k
kri alb 2 r 1
osl alb 3 w 1
osl got 2 o
osl ore 2 yg
ore got 2 b
ore sto 2 pk
ore nor 2 x
ore sun 4 o
sun sto 4 xx
sto nor 1 or
got nor 3 x
nor kar 3 wy
got kob 2 k 1
alb got 2 x 1
alb aar 1 p
aar kob 1 x 1
kob kar 2 gb 1
sto tur 3 b 1
sto hel 4 yx 1
sto tal 4 g 2
hel tal 2 p 1
tam tur 1 r
tam lah 1 b
tam hel 1 o
lah hel 1 k
tur hel 1 p`;
const noCities=Object.fromEntries(NO_ROWS.split('\n').map(s=>{let [id,name,x,y]=s.split('|');return [id,{id,name,x:+x,y:+y}]}));
const noRoutes=NO_EDGES.split('\n').flatMap(s=>{let [a,b,n,cs,f=0,t=0,ind=0]=s.split(' ');return [...cs].map((c,i)=>({id:`${a}-${b}-${n}-${i}`,a,b,length:+n,color:colorMap[c],group:+ind?`${a}-${b}-${n}-${i}`:[a,b].sort().join('-'),lane:i,lanes:cs.length,ferry:+f,tunnel:!!+t,nordic:true,special9:+n===9}))});
const noNames=Object.fromEntries(Object.values(noCities).map(c=>[normTTR(c.name),c.id]));
TTR_MAPS['nordic-2007']={id:'nordic-2007',name:'북유럽 · 2007 (지도 검수판)',cities:noCities,routes:noRoutes,tickets:TTR_TICKETS['nordic-2007'].tickets.map(t=>({...t,a:noNames[normTTR(t.fromCity)],b:noNames[normTTR(t.toCity)]})),width:800,height:1170,rules:{...TTR_MAPS['usa-2004'].rules,maxPlayers:3,trains:40,initialDraw:5,discardInitial:true,discardAllTickets:true,doubleMin:3,nordic:true,longestBonus:0,completedBonus:10,routePoints:[0,1,2,4,7,10,15,0,0,27]}};

// Render distinct parallel tracks separately even where their rule groups differ.
for(const r of noRoutes){const parallel=noRoutes.filter(t=>[t.a,t.b].sort().join('-')===[r.a,r.b].sort().join('-'));r.lanes=parallel.length;r.lane=parallel.indexOf(r);}
// First Journey USA: board-photo transcription, provisional until physical-board audit.
const FJ_ROWS=`sea|Seattle|55|65
sf|San Francisco|45|305
los|Los Angeles|125|455
cal|Calgary|245|45
hel|Helena|210|170
sal|Salt Lake City|210|300
alb|Albuquerque|320|455
den|Denver|355|310
win|Winnipeg|420|60
dul|Duluth|535|125
kan|Kansas City|515|315
dal|Dallas|515|455
chi|Chicago|630|225
mon|Montreal|770|65
ny|New York|855|135
was|Washington|835|265
atl|Atlanta|735|380
no|New Orleans|650|490
mia|Miami|850|535`;
const FJ_EDGES=`sea cal 3 kr
sea hel 2 y
sea sal 3 wy
sea sf 3 gb
sf sal 2 yg
sf los 1 yk
los sal 2 r
los alb 3 bw
cal hel 1 rw
cal win 3 yg
hel win 3 b
hel sal 1 kg
hel den 2 y
win dul 1 kr
dul den 4 k
dul kan 2 rw
dul chi 1 br
dul mon 3 bg
sal den 2 kb
sal alb 2 y
den alb 1 br
den kan 2 wg
alb dal 2 gk
kan dal 1 yr
kan chi 1 ky
kan atl 3 b
dal atl 3 w
dal no 2 rb
chi mon 3 y
chi ny 3 rw
chi was 3 k
chi atl 2 g
mon ny 1 kr
ny was 1 by
was atl 2 wy
was mia 4 gr
atl no 1 rk
atl mia 2 bk
no mia 3 yw`;
const fjCities=Object.fromEntries(FJ_ROWS.split('\n').map(s=>{let [id,name,x,y]=s.split('|');return [id,{id,name,x:+x,y:+y}]}));
const fjRoutes=FJ_EDGES.split('\n').flatMap(s=>{let [a,b,n,cs]=s.split(' ');return [...cs].map((c,i)=>({id:`${a}-${b}-${i}`,a,b,length:+n,color:colorMap[c],group:[a,b].sort().join('-'),lane:i,lanes:cs.length}))});
const fjNames=Object.fromEntries(Object.values(fjCities).map(c=>[normTTR(c.name),c.id]));
TTR_MAPS['first-journey-us']={id:'first-journey-us',name:'첫 여행 · 미국 (지도 검수판)',cities:fjCities,routes:fjRoutes,tickets:TTR_TICKETS['first-journey-us'].tickets.map(t=>({...t,a:fjNames[normTTR(t.fromCity)],b:fjNames[normTTR(t.toCity)]})),width:920,height:580,rules:{...TTR_MAPS['usa-2004'].rules,firstJourney:true,maxPlayers:4,trains:20,colors:['black','yellow','red','green','blue','white'],colorCount:10,wildCount:12,initialDraw:2,initialKeep:2,ticketDraw:2,ticketKeep:2,faceCount:0,doubleMin:2,endTrains:0,longestBonus:0,routePoints:[0,0,0,0,0],west:['sea','sf','los'],east:['ny','was','mia']}};

const {TTR_MAPS:EMAPS,TTR_COLORS:ECOLORS}={TTR_MAPS,TTR_COLORS};
const TTRCore=(()=>{
const assert=(b,m)=>{if(!b)throw Error(m)};
function rand(s){s.rng=(Math.imul(s.rng,1664525)+1013904223)>>>0;return s.rng/4294967296}
function shuffle(s,a){for(let i=a.length-1;i>0;i--){let j=Math.floor(rand(s)*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function popCard(s){if(!s.deck.length&&s.discard.length)s.deck=shuffle(s,s.discard.splice(0));return s.deck.pop()}
function market(s){let q=EMAPS[s.mapId].rules;const fill=()=>{while(s.face.length<q.faceCount){let c=popCard(s);if(!c)break;s.face.push(c)}};fill();if(q.nordic||q.firstJourney)return;while(s.face.length===q.faceCount&&s.face.filter(c=>c==='wild').length>=3){const pool=[...s.face,...s.deck,...s.discard];if(pool.filter(c=>c!=='wild').length<3)break;s.discard.push(...s.face.splice(0));fill()}}
function log(s,p,msg){s.log.push({p,msg});if(s.log.length>150)s.log.shift()}
function create(mapId,n,seed=Date.now()){const m=EMAPS[mapId];assert(m,'미지원 지도');const q=m.rules;assert(Number.isInteger(n)&&n>=q.minPlayers&&n<=q.maxPlayers,'인원 오류');let s={mapId,rng:seed>>>0,turn:0,phase:'setup',drawn:0,deck:[],discard:[],face:[],ticketDeck:[],retiredTickets:[],setupHands:[],pending:[],stations:{},tunnel:null,owners:{},players:[],final:null,turns:0,stalls:0,log:[],result:null};for(let c of q.colors||ECOLORS)s.deck.push(...Array(q.colorCount).fill(c));s.deck.push(...Array(q.wildCount).fill('wild'));shuffle(s,s.deck);s.ticketDeck=shuffle(s,m.tickets.filter(t=>!q.longInitial||t.kind!=='long').map(t=>t.id));let longs=shuffle(s,m.tickets.filter(t=>q.longInitial&&t.kind==='long').map(t=>t.id));for(let i=0;i<n;i++)s.setupHands.push([...longs.splice(0,q.longInitial||0),...s.ticketDeck.splice(0,q.initialDraw-(q.longInitial||0))]);s.retiredTickets.push(...longs);for(let i=0;i<n;i++)s.players.push({hand:Array.from({length:q.startCards},()=>popCard(s)),tickets:[],trains:q.trains,score:0});market(s);if(q.firstJourney){for(let i=0;i<n;i++){s.players[i].tickets=s.setupHands[i];s.players[i].completed=[];s.players[i].coast=false}s.setupHands=[];s.phase='action'}else s.pending=s.setupHands.shift();return s}
const map=s=>EMAPS[s.mapId];const rules=s=>map(s).rules;
function open(s,r,p){return s.owners[r.id]===undefined&&!map(s).routes.some(o=>o.group===r.group&&s.owners[o.id]!==undefined&&(s.players.length<rules(s).doubleMin||s.owners[o.id]===p))}
function payment(hand,r,color,wild,sub=0,extra=null){if(r.nordic){if(!ECOLORS.includes(color)||r.color!=='gray'&&r.color!==color||!Number.isInteger(wild)||!Number.isInteger(sub)||wild<0||sub<0||wild+sub>r.length)return null;let rate=r.special9?4:r.ferry?3:0;if(!rate&&sub||!r.ferry&&!r.tunnel&&wild||r.ferry&&wild+sub<r.ferry)return null;let normal=r.length-wild-sub,base=[...Array(normal).fill(color),...Array(wild).fill('wild')],rest=[...hand];for(let c of base){let i=rest.indexOf(c);if(i<0)return null;rest.splice(i,1)}let n=sub*rate;if(rest.length<n)return null;let chosen=extra??rest.sort((a,b)=>(a==='wild')-(b==='wild')||rest.filter(c=>c===a).length-rest.filter(c=>c===b).length).slice(0,n);if(!Array.isArray(chosen)||chosen.length!==n)return null;for(let c of chosen){let i=rest.indexOf(c);if(i<0)return null;rest.splice(i,1)}return [...base,...chosen]}if(!ECOLORS.includes(color)||r.color!=='gray'&&r.color!==color||!Number.isInteger(wild)||wild<(r.ferry||0)||wild>r.length)return null;let normal=r.length-wild;if(hand.filter(c=>c===color).length<normal||hand.filter(c=>c==='wild').length<wild)return null;return [...Array(normal).fill(color),...Array(wild).fill('wild')]}
function claimOptions(s,p){let a=[];for(let r of map(s).routes)if(r.length<=s.players[p].trains&&open(s,r,p))for(let c of r.color==='gray'?ECOLORS:[r.color]){if(r.nordic){for(let w=0;w<=r.length;w++)for(let sub=0;sub<=(r.ferry||r.special9?r.length:0);sub++){let pay=payment(s.players[p].hand,r,c,w,sub);if(pay)a.push({type:'claim',route:r.id,color:c,wild:w,sub,pay});}continue}let w=Math.max(r.ferry||0,r.length-s.players[p].hand.filter(v=>v===c).length);if(payment(s.players[p].hand,r,c,w))a.push({type:'claim',route:r.id,color:c,wild:w});if(r.tunnel&&w<r.length&&payment(s.players[p].hand,r,c,r.length))a.push({type:'claim',route:r.id,color:c,wild:r.length})}return a}
function connected(m,owners,p,a,b){let seen=new Set([a]),queue=[a];while(queue.length){let u=queue.pop();if(u===b)return true;for(let r of m.routes)if(owners[r.id]===p){let v=r.a===u?r.b:r.b===u?r.a:null;if(v&&!seen.has(v)){seen.add(v);queue.push(v)}}}return false}
function longest(m,owners,p){let adj={};for(let r of m.routes)if(owners[r.id]===p){(adj[r.a]??=[]).push([r.b,r]);(adj[r.b]??=[]).push([r.a,r])}let best=0;function dfs(u,used,len){best=Math.max(best,len);for(let [v,r] of adj[u]||[])if(!used.has(r.id)){used.add(r.id);dfs(v,used,len+r.length);used.delete(r.id)}}for(let u of Object.keys(adj))dfs(u,new Set(),0);return best}
function stationOptions(s,p){let n=Object.values(s.stations).filter(i=>i===p).length;if(n>=(rules(s).stations||0))return [];let a=[];for(let city of Object.keys(map(s).cities))if(s.stations[city]===undefined)for(let color of ECOLORS){for(let wild=0;wild<=n+1;wild++)if(payment(s.players[p].hand,{color:'gray',length:n+1},color,wild))a.push({type:'station',city,color,wild})}return a}
function stationScore(m,owners,stations,p,tickets){let cities=Object.keys(stations).filter(c=>stations[c]===p),best=null;function walk(i,borrowed){if(i===cities.length){let o={...owners};for(let id of borrowed)o[id]=p;let ts=tickets.map(t=>({...t,done:connected(m,o,p,t.a,t.b)})),points=ts.reduce((a,t)=>a+(t.done?1:-1)*t.points,0),completed=ts.filter(t=>t.done).length;if(!best||points>best.points||points===best.points&&completed>best.completed)best={ts,points,completed,borrowed:[...borrowed]};return}let c=cities[i];walk(i+1,borrowed);for(let r of m.routes)if((r.a===c||r.b===c)&&owners[r.id]!==undefined&&owners[r.id]!==p)walk(i+1,[...borrowed,r.id])}walk(0,[]);return best}
function spend(s,pl,cards){for(let c of cards){pl.hand.splice(pl.hand.indexOf(c),1);s.discard.push(c)}}
function firstFinish(s,reason){let all=s.players.map((p,i)=>({player:i,completed:p.completed.length+Number(p.coast),regular:p.completed.length,coast:p.coast,total:p.completed.length+Number(p.coast)})).sort((a,b)=>b.total-a.total);let winners=reason==='six-tickets'?[s.turn]:all.filter(p=>p.total===all[0].total).map(p=>p.player);s.result={reason,ranking:all,winners};s.phase='ended'}
function firstComplete(s,p){let m=map(s),pl=s.players[p];while(true){let id=pl.tickets.find(id=>{let t=m.tickets.find(t=>t.id===id);return connected(m,s.owners,p,t.a,t.b)});if(!id)break;pl.tickets.splice(pl.tickets.indexOf(id),1);pl.completed.push(id);pl.score=pl.completed.length+Number(pl.coast);log(s,p,'목적지 완수!');if(pl.score>=6){firstFinish(s,'six-tickets');return}if(s.ticketDeck.length)pl.tickets.push(s.ticketDeck.shift())}if(!pl.coast&&m.rules.west.some(a=>m.rules.east.some(b=>connected(m,s.owners,p,a,b)))){pl.coast=true;pl.score=pl.completed.length+1;log(s,p,'해안 횡단 보너스!');if(pl.score>=6){firstFinish(s,'six-tickets');return}}}
function build(s,p,r){let pl=s.players[p];s.owners[r.id]=p;pl.trains-=r.length;pl.score+=rules(s).routePoints[r.length];log(s,p,`${map(s).cities[r.a].name} – ${map(s).cities[r.b].name} 건설`);if(rules(s).firstJourney){firstComplete(s,p);if(s.phase==='ended'){s.turns++;return}if(!pl.trains){s.turns++;firstFinish(s,'last-train');return}}endTurn(s)}
function tunnelOptions(s){let t=s.tunnel,hand=s.players[s.turn].hand,opts=[{type:'tunnel-cancel'}];for(let w=0;w<=t.extra;w++){if(t.allWild&&w!==t.extra)continue;let pay=[...Array(t.extra-w).fill(t.color),...Array(w).fill('wild')];if(pay.every(c=>hand.filter(x=>x===c).length>=pay.filter(x=>x===c).length))opts.push({type:'tunnel-pay',wild:w})}return opts}
function finish(s,reason){let m=map(s),q=m.rules;if(q.firstJourney){firstFinish(s,reason);return}let all=s.players.map((p,i)=>{let st=stationScore(m,s.owners,s.stations,i,p.tickets.map(id=>m.tickets.find(t=>t.id===id))),used=Object.values(s.stations).filter(x=>x===i).length;return {player:i,route:p.score,tickets:st.ts,completed:st.completed,ticketPoints:st.points,borrowed:st.borrowed,stationsUsed:used,stationPoints:((q.stations||0)-used)*(q.stationBonus||0),longest:longest(m,s.owners,i)}});let max=Math.max(...all.map(p=>q.completedBonus?p.completed:p.longest));for(let p of all){p.bonus=q.completedBonus?(p.completed===max?q.completedBonus:0):(p.longest===max?q.longestBonus:0);p.total=p.route+p.ticketPoints+p.bonus+p.stationPoints}let cmp=(a,b)=>b.total-a.total||b.completed-a.completed||(q.nordic?b.longest-a.longest:a.stationsUsed-b.stationsUsed||b.bonus-a.bonus);all.sort(cmp);s.result={reason,ranking:all,winners:all.filter(p=>cmp(p,all[0])===0).map(p=>p.player)};s.phase='ended'}
function endTurn(s,pass=false){let q=rules(s),p=s.turn;s.turns++;s.stalls=pass?s.stalls+1:0;s.drawn=0;if(s.final!==null){s.final--;if(!s.final){finish(s,'last-round');return}}else if(!q.firstJourney&&s.players[p].trains<=q.endTrains){s.final=s.players.length;log(s,p,'마지막 라운드 시작')}if(s.stalls>=s.players.length){finish(s,'no-legal-actions');return}s.turn=(p+1)%s.players.length;s.phase='action'}
function drawOptions(s){let a=[];if(s.deck.length+s.discard.length)a.push({type:'draw',source:'deck'});s.face.forEach((c,i)=>{if(rules(s).nordic||!s.drawn||c!=='wild')a.push({type:'draw',source:'face',index:i})});return a}
function legal(s){if(s.phase==='ended')return [];if(s.phase==='tunnel')return tunnelOptions(s);if(s.phase==='setup'||s.phase==='tickets')return [{type:'keep'}];let a=drawOptions(s);if(!s.drawn){a.push(...claimOptions(s,s.turn),...stationOptions(s,s.turn));if(rules(s).firstJourney){if(s.ticketDeck.length>=2&&s.players[s.turn].tickets.length===2)a.push({type:'replace-tickets'})}else if(s.ticketDeck.length)a.push({type:'tickets'});if(!a.length)a.push({type:'pass'})}return a}
function apply(s,a,p=s.turn){assert(s.phase!=='ended'&&p===s.turn,'턴 오류');let m=map(s),q=m.rules,pl=s.players[p];if(s.phase==='setup'||s.phase==='tickets'){assert(a.type==='keep'&&Array.isArray(a.ids),'티켓 선택 필요');let initial=s.phase==='setup',min=Math.min(s.pending.length,initial?q.initialKeep:q.ticketKeep);assert(new Set(a.ids).size===a.ids.length&&a.ids.length>=min&&a.ids.every(id=>s.pending.includes(id)),'티켓 선택 오류');pl.tickets.push(...a.ids);(q.discardAllTickets||initial&&q.discardInitial?s.retiredTickets:s.ticketDeck).push(...s.pending.filter(id=>!a.ids.includes(id)));s.pending=[];log(s,p,`목적지 ${a.ids.length}장 보유`);if(initial){s.turn++;if(s.turn===s.players.length){s.turn=0;s.phase='action'}else s.pending=s.setupHands.shift()}else endTurn(s);return s}
if(s.phase==='tunnel'){assert(tunnelOptions(s).some(x=>x.type===a.type&&x.wild===a.wild),'터널 지불 오류');let t=s.tunnel,r=m.routes.find(r=>r.id===t.route);s.tunnel=null;s.discard.push(...t.revealed);if(a.type==='tunnel-cancel'){pl.hand.push(...t.base);log(s,p,'터널 건설 포기');endTurn(s);return s}spend(s,pl,[...Array(t.extra-a.wild).fill(t.color),...Array(a.wild).fill('wild')]);s.discard.push(...t.base);build(s,p,r);return s}
if(a.type==='draw'){assert(drawOptions(s).some(d=>d.source===a.source&&d.index===a.index),'카드 선택 오류');let c=a.source==='deck'?popCard(s):s.face.splice(a.index,1)[0];pl.hand.push(c);s.drawn+=!q.nordic&&a.source==='face'&&c==='wild'?2:1;market(s);log(s,p,a.source==='face'?`공개 ${c} 카드 획득`:'비공개 카드 획득');if(s.drawn>=2||!drawOptions(s).length)endTurn(s);return s}
assert(!s.drawn,'두 번째 카드만 가능');if(a.type==='claim'){let r=m.routes.find(r=>r.id===a.route);assert(r&&r.length<=pl.trains&&open(s,r,p),'노선 선택 오류');let pay=payment(pl.hand,r,a.color,a.wild,a.sub??0,a.extra??null);assert(pay,'카드 부족');if(r.tunnel){for(let c of pay)pl.hand.splice(pl.hand.indexOf(c),1);let revealed=[];for(let i=0;i<3;i++){let c=popCard(s);if(c)revealed.push(c)}let allWild=a.wild===r.length,extra=revealed.filter(c=>c==='wild'||!allWild&&c===a.color).length;s.tunnel={route:r.id,color:a.color,allWild,extra,revealed,base:pay};s.phase='tunnel';log(s,p,`터널 공개: ${revealed.join(', ')} / 추가 ${extra}장`)}else{spend(s,pl,pay);build(s,p,r)}}else if(a.type==='station'){assert(stationOptions(s,p).some(x=>x.city===a.city&&x.color===a.color&&x.wild===a.wild),'기차역 건설 오류');let len=Object.values(s.stations).filter(x=>x===p).length+1;spend(s,pl,payment(pl.hand,{color:'gray',length:len},a.color,a.wild));s.stations[a.city]=p;log(s,p,`${m.cities[a.city].name} 기차역 건설`);endTurn(s)}else if(a.type==='replace-tickets'){assert(q.firstJourney&&pl.tickets.length===2&&s.ticketDeck.length>=2,'교체 불가');s.retiredTickets.push(...pl.tickets);pl.tickets=s.ticketDeck.splice(0,2);log(s,p,'목적지 2장 교체');firstComplete(s,p);if(s.phase==='ended'){s.turns++;return s}endTurn(s)}else if(a.type==='tickets'){assert(!q.firstJourney&&s.ticketDeck.length,'티켓 없음');s.pending=s.ticketDeck.splice(0,q.ticketDraw);s.phase='tickets'}else if(a.type==='pass'){assert(legal(s).some(a=>a.type==='pass'),'가능한 행동 있음');endTurn(s,true)}else throw Error('알 수 없는 행동');return s}
function view(s,p){assert(s.players[p],'플레이어 오류');return {mapId:s.mapId,turn:s.turn,phase:s.phase,drawn:s.drawn,owners:{...s.owners},stations:{...s.stations},tunnel:s.tunnel?{...s.tunnel,base:[...s.tunnel.base],revealed:[...s.tunnel.revealed]}:null,face:[...s.face],deckCount:s.deck.length+s.discard.length,ticketCount:s.ticketDeck.length,pending:p===s.turn?[...s.pending]:[],final:s.final,turns:s.turns,players:s.players.map((q,i)=>i===p?{...q,hand:[...q.hand],tickets:[...q.tickets],...(q.completed?{completed:[...q.completed]}:{})}:{trains:q.trains,score:q.score,handCount:q.hand.length,ticketCount:q.tickets.length,...(q.completed?{completed:[...q.completed],coast:q.coast}:{})})}}
return {create,apply,legal,view,connected,longest,open,payment,claimOptions,finish,map,rules,stationScore,stationOptions};})();

const AI_CORE=TTRCore;
const AI_DATA={TTR_MAPS,TTR_COLORS};
const TTRAI=(()=>{
function path(v,p,a,b,planned=new Set()){const m=AI_DATA.TTR_MAPS[v.mapId],me=v.players[p],dist={[a]:0},prev={},todo=new Set(Object.keys(m.cities));while(todo.size){let u=[...todo].reduce((a,b)=>(dist[a]??Infinity)<(dist[b]??Infinity)?a:b);if(!Number.isFinite(dist[u]))break;if(u===b){let rs=[];while(u!==a){let [w,r]=prev[u];rs.push(r);u=w}return {cost:dist[b],routes:rs.reverse()}}todo.delete(u);for(let r of m.routes){let w=r.a===u?r.b:r.b===u?r.a:null;if(!w||!todo.has(w))continue;let own=v.owners[r.id]===p;if(!own&&(!AI_CORE.open(v,r,p)||r.length>me.trains))continue;let cost=own?0:planned.has(r.id)?r.length*.12:r.length+.3+(r.tunnel?.65:0)+(r.ferry||0)*.65;if((dist[w]??Infinity)>dist[u]+cost){dist[w]=dist[u]+cost;prev[w]=[u,r]}}}return {cost:Infinity,routes:[]}}
function firstChoose(v,p,legal){let m=AI_DATA.TTR_MAPS[v.mapId],me=v.players[p],targets=new Map();let paths=me.tickets.map(id=>{let t=m.tickets.find(t=>t.id===id);return path(v,p,t.a,t.b)}).filter(q=>Number.isFinite(q.cost)&&q.routes.filter(r=>v.owners[r.id]!==p).reduce((n,r)=>n+r.length,0)<=me.trains);for(let q of paths)for(let r of q.routes)if(v.owners[r.id]!==p)targets.set(r.id,(targets.get(r.id)||0)+12/(q.cost+1));let claims=legal.filter(a=>a.type==='claim').map(a=>{let r=m.routes.find(r=>r.id===a.route),own={...v.owners,[r.id]:p},gain=me.tickets.filter(id=>{let t=m.tickets.find(t=>t.id===id);return AI_CORE.connected(m,own,p,t.a,t.b)}).length,coast=!me.coast&&m.rules.west.some(x=>m.rules.east.some(y=>AI_CORE.connected(m,own,p,x,y)));return {a,val:(targets.get(r.id)||0)*2+gain*10+Number(coast)*10-a.wild*.25-r.length*.2}}).sort((a,b)=>b.val-a.val);let replace=legal.find(a=>a.type==='replace-tickets'),draw=legal.find(a=>a.type==='draw');if(!paths.length&&replace)return replace;if(claims.length&&(claims[0].val>0||!draw||me.hand.length>=10))return claims[0].a;return draw||replace||claims[0]?.a||legal[0]}
function choose(v,p,legal){if(AI_DATA.TTR_MAPS[v.mapId].rules.firstJourney)return firstChoose(v,p,legal);if(v.phase==='tunnel')return legal.filter(a=>a.type==='tunnel-pay').sort((a,b)=>a.wild-b.wild)[0]||legal[0];let m=AI_DATA.TTR_MAPS[v.mapId],me=v.players[p],ts=me.tickets.map(id=>m.tickets.find(t=>t.id===id)),target=new Map(),planned=new Set();for(let t of [...ts].sort((a,b)=>b.points-a.points)){let q=path(v,p,t.a,t.b,planned);if(q.cost===Infinity||q.cost>me.trains+4)continue;for(let r of q.routes)if(v.owners[r.id]!==p){target.set(r.id,(target.get(r.id)||0)+t.points/(q.cost+2));planned.add(r.id)}}if(v.phase==='setup'||v.phase==='tickets'){let opts=v.pending.map(id=>{let t=m.tickets.find(t=>t.id===id),q=path(v,p,t.a,t.b,planned);return {id,cost:q.cost,value:t.points/(q.cost+2)}}).sort((a,b)=>b.value-a.value||a.cost-b.cost);let min=Math.min(opts.length,v.phase==='setup'?m.rules.initialKeep:m.rules.ticketKeep);return {type:'keep',ids:opts.filter((x,i)=>i<min||(x.cost<=Math.min(8,me.trains*.55)&&x.value>=.8)).map(x=>x.id)}}if(m.rules.stations&&v.phase==='action'&&!v.drawn&&ts.length){let old=AI_CORE.stationScore(m,v.owners,v.stations,p,ts).points,best=null;let seen=new Set();for(let a of legal.filter(x=>x.type==='station').sort((a,b)=>a.wild-b.wild)){if(seen.has(a.city))continue;seen.add(a.city);if(!m.routes.some(r=>(r.a===a.city||r.b===a.city)&&v.owners[r.id]!==undefined&&v.owners[r.id]!==p))continue;let gain=AI_CORE.stationScore(m,v.owners,{...v.stations,[a.city]:p},p,ts).points-old-4;if(gain>0&&(!best||gain>best.gain))best={a,gain}}if(best)return best.a}let claims=legal.filter(a=>a.type==='claim').map(a=>{let r=m.routes.find(r=>r.id===a.route);let val=(target.get(r.id)||0)*5+m.rules.routePoints[r.length]*.65-a.wild*.7-(a.sub||0)*(r.special9?3:2)*.7-(r.tunnel?Math.max(0,2-(me.hand.filter(x=>x===a.color||x==='wild').length-r.length))*1.4:0);return {a,val,r}}).sort((a,b)=>b.val-a.val);if(claims.length&&(claims[0].val>=4||v.final!==null||me.hand.length>=11||!legal.some(a=>a.type==='draw')))return claims[0].a;
let wanted={};for(let [id,w] of target){let r=m.routes.find(r=>r.id===id);let choices=r.color==='gray'?AI_DATA.TTR_COLORS:[r.color];let c=[...choices].sort((a,b)=>me.hand.filter(x=>x===b).length-me.hand.filter(x=>x===a).length)[0];let shortage=Math.max(0,r.length-me.hand.filter(x=>x===c||x==='wild'&&(!m.rules.nordic||r.tunnel||r.ferry)).length);if(shortage)wanted[c]=(wanted[c]||0)+w/(shortage+.4)}let ds=legal.filter(a=>a.type==='draw').map(a=>{let c=a.source==='face'?v.face[a.index]:null;return {a,val:c==='wild'?1.5+Math.max(0,...Object.values(wanted))*.65:c?(wanted[c]||0)+me.hand.filter(x=>x===c).length*.16:.9}}).sort((a,b)=>b.val-a.val);if(!v.drawn&&!target.size&&ts.length<5&&me.trains>13&&v.turns>15&&v.final===null&&legal.some(a=>a.type==='tickets')&&(!claims.length||claims[0].val<3))return {type:'tickets'};return ds[0]?.a||claims[0]?.a||legal[0]}
function step(s){let p=s.turn;return AI_CORE.apply(s,choose(AI_CORE.view(s,p),p,AI_CORE.legal(s)),p)}return {choose,step,path};})();
const TTRAdvanced=(()=>{
const C=AI_CORE, maps=AI_DATA.TTR_MAPS, palette=AI_DATA.TTR_COLORS;
const cache=new Map();
function index(m){if(!cache.has(m.id)){let nodes=Object.keys(m.cities), ix=Object.fromEntries(nodes.map((x,i)=>[x,i])),adj=nodes.map(()=>[]),groups={};for(let r of m.routes){adj[ix[r.a]].push([ix[r.b],r]);adj[ix[r.b]].push([ix[r.a],r]);(groups[r.group]??=[]).push(r)}cache.set(m.id,{nodes,ix,adj,groups,byId:Object.fromEntries(m.routes.map(r=>[r.id,r])),tickets:Object.fromEntries(m.tickets.map(t=>[t.id,t]))})}return cache.get(m.id)}
function context(v,p){let m=maps[v.mapId],q=m.rules,me=v.players[p],idx=index(m),count=Object.fromEntries([...palette,'wild'].map(c=>[c,0]));for(let c of me.hand)count[c]++;let valid={},cost={},preferred={},need={},ownDegree={};for(let r of m.routes){let own=v.owners[r.id]===p;if(own){ownDegree[r.a]=(ownDegree[r.a]||0)+1;ownDegree[r.b]=(ownDegree[r.b]||0)+1}valid[r.id]=own||(v.owners[r.id]===undefined&&r.length<=me.trains&&!idx.groups[r.group].some(o=>v.owners[o.id]!==undefined&&(v.players.length<q.doubleMin||v.owners[o.id]===p)));if(!valid[r.id]||own)continue;let cs=r.color==='gray'?(q.colors||palette):[r.color],w=(!q.nordic||r.tunnel||r.ferry)?count.wild:0;let best=Infinity;for(let color of cs){let f=r.ferry||0,missing=Math.max(0,f-w,r.length-count[color]-w);if(q.nordic&&r.ferry)missing=Math.min(missing,Math.max(0,r.length-f-count[color]-Math.max(0,w-f))+Math.max(0,f-w)*1.8);let extra=r.tunnel?Math.max(0,2-(count[color]+w-r.length)):0;let val=missing+extra*.35+(color==='wild'?1:0);if(val<best){best=val;preferred[r.id]=color;need[r.id]=missing}}cost[r.id]=r.length*.72+best*.72+.25+(r.tunnel?.45:0)+(r.ferry||0)*.20;}
return {v,p,m,q,me,idx,count,valid,cost,preferred,need,ownDegree}}
function search(k,a,b,planned=new Set(),ban=null,physical=false){let {idx,v,p,valid,cost}=k, start=idx.ix[a],end=idx.ix[b];if(start===undefined||end===undefined)return null;let n=idx.nodes.length,d=new Float64Array(n).fill(Infinity),prev=new Array(n),used=new Uint8Array(n);d[start]=0;for(let i=0;i<n;i++){let u=-1,best=Infinity;for(let j=0;j<n;j++)if(!used[j]&&d[j]<best){u=j;best=d[j]}if(u<0)return null;if(u===end){let routes=[];while(u!==start){let [w,r]=prev[u];routes.push(r);u=w}routes.reverse();let fresh=routes.filter(r=>v.owners[r.id]!==p&&!planned.has(r.id));return {routes,fresh,length:fresh.reduce((a,r)=>a+r.length,0),cost:best}}used[u]=1;for(let [w,r] of idx.adj[u]){if(used[w]||r.id===ban||!valid[r.id])continue;let z=v.owners[r.id]===p?0:planned.has(r.id)?.015:physical?r.length:cost[r.id];if(d[w]>best+z){d[w]=best+z;prev[w]=[u,r]}}}return null}
function feasible(k,a,b,planned=new Set(),budget=k.me.trains,ban=null){let q=search(k,a,b,planned,ban);if(q&&q.length<=budget)return q;q=search(k,a,b,planned,ban,true);return q&&q.length<=budget?q:null}
function plan(k,tickets){let {q,me}=k,remaining=[...tickets],planned=new Set(),target={},chosen=[],budget=me.trains;while(remaining.length){let best=null;for(let t of remaining){let path=feasible(k,t.a,t.b,planned,budget);if(!path)continue;let value=q.firstJourney?12:Math.max(3,t.points)*2;let merit=value/(path.cost+2);if(!best||merit>best.merit)best={t,path,value,merit}}if(!best)break;remaining=remaining.filter(t=>t!==best.t);chosen.push(best);budget-=best.path.length;for(let r of best.path.fresh)planned.add(r.id);for(let r of best.path.routes)if(k.v.owners[r.id]!==k.p)target[r.id]=(target[r.id]||0)+best.value/(best.path.cost+3)}return {target,planned,chosen,budget}}
function keep(k){let {v,q,me,idx}=k,initial=v.phase==='setup',min=Math.min(v.pending.length,initial?q.initialKeep:q.ticketKeep),ts=me.tickets.map(id=>idx.tickets[id]),base=plan(k,ts),pending=v.pending.map(id=>idx.tickets[id]),best=null;for(let mask=1;mask<(1<<pending.length);mask++){let pick=pending.filter((t,i)=>mask>>i&1);if(pick.length<min)continue;let planned=new Set(base.planned),budget=base.budget,val=0;for(let t of [...pick].sort((a,b)=>{let x=feasible(k,a.a,a.b,planned,budget),y=feasible(k,b.a,b.b,planned,budget);return b.points/((y?.cost??999)+2)-a.points/((x?.cost??999)+2)})){let path=feasible(k,t.a,t.b,planned,budget);if(!path){val-=t.points*1.4;continue}let late=v.final!==null||me.trains<=5,certainty=path.length===0?1:late?.10:Math.max(.18,.96-path.cost/(initial?38:28));val+=t.points*(certainty*2-1)-path.cost*.32-0.8;if(path.length>0&&path.length>budget*.75)val-=2;budget-=path.length;for(let r of path.fresh)planned.add(r.id)}if(!best||val>best.val)best={val,ids:pick.map(t=>t.id)}}return {type:'keep',ids:best?.ids||v.pending.slice(0,min)}}
function tunnelRisk(k,a,r){let {count}=k,normal=r.length-a.wild-(a.sub||0),all=a.wild===r.length,spare=all?count.wild-a.wild:count[a.color]+count.wild-normal-a.wild;let prob=all?.13:.25;let fail=0;for(let i=0;i<=3;i++)if(i>spare)fail+=[1,3,3,1][i]*prob**i*(1-prob)**(3-i);return fail}
function station(k,legal,ts){let {m,v,p}=k;if(!k.q.stations||!ts.length||!legal.some(a=>a.type==='station'))return null;let old=C.stationScore(m,v.owners,v.stations,p,ts).points,best=null,seen=new Set();for(let a of legal.filter(x=>x.type==='station').sort((a,b)=>a.wild-b.wild)){if(seen.has(a.city))continue;seen.add(a.city);if(!m.routes.some(r=>(r.a===a.city||r.b===a.city)&&v.owners[r.id]!==undefined&&v.owners[r.id]!==p))continue;let gain=C.stationScore(m,v.owners,{...v.stations,[a.city]:p},p,ts).points-old-4-a.wild*.8;if(gain>0&&(!best||gain+3>best.val))best={a,val:gain+3}}return best}
function firstEasy(v,p,legal){let k=context(v,p),{m,me,idx}=k,draw=legal.find(a=>a.type==='draw'),replace=legal.find(a=>a.type==='replace-tickets');let t=idx.tickets[me.tickets[0]],path=t?search(k,t.a,t.b,new Set(),null,true):null;if((!path||path.length>me.trains)&&replace)return replace;let ids=new Set(path?.routes.map(r=>r.id)||[]),claims=legal.filter(a=>a.type==='claim').map(a=>{let r=idx.byId[a.route];return {a,val:(ids.has(r.id)?6:0)+(k.ownDegree[r.a]||k.ownDegree[r.b]?1:0)+r.length*.6-a.wild*.5}}).sort((a,b)=>b.val-a.val);if(claims[0]&&(ids.has(claims[0].a.route)||me.hand.length>=9||!draw))return claims[0].a;return draw||replace||claims[0]?.a||legal[0]}
function choose(v,p,legal,level='normal'){if(level==='auto')level=v.mapId==='europe-2005'?'baseline':'normal';if(level==='baseline')return TTRAI.choose(v,p,legal);if(level==='easy'&&maps[v.mapId].rules.firstJourney)return firstEasy(v,p,legal);if(level==='easy'&&v.phase==='action'&&!v.drawn&&((v.turns*17+p*11+v.players[p].hand.length*3)%7===0)){let draw=legal.find(a=>a.type==='draw'&&a.source==='deck');if(draw&&v.players[p].hand.length<12)return draw;}if(v.phase==='tunnel')return legal.filter(a=>a.type==='tunnel-pay').sort((a,b)=>a.wild-b.wild)[0]||legal[0];let k=context(v,p),{q,m,me,count,idx}=k;if(v.phase==='setup'||v.phase==='tickets')return keep(k);let ts=me.tickets.map(id=>idx.tickets[id]),secured=q.stations?new Set(C.stationScore(m,v.owners,v.stations,p,ts).ts.filter(t=>t.done).map(t=>t.id)):new Set(),pl=plan(k,ts.filter(t=>!secured.has(t.id))),target=pl.target,first=q.firstJourney,draws=legal.filter(a=>a.type==='draw'),late=v.final!==null||v.players.some((x,i)=>i!==p&&x.trains<=5),firstNear=first&&v.players.some(x=>x.score>=4),urgent=late||firstNear;if(q.stations&&pl.budget>=4){let extras=m.routes.filter(r=>v.owners[r.id]===undefined&&k.valid[r.id]&&r.length>=4&&r.length<=pl.budget&&!target[r.id]).map(r=>({r,val:(q.routePoints[r.length]||0)/(2+(k.need[r.id]||0)*1.6+(r.tunnel?1.5:0))})).sort((a,b)=>b.val-a.val);if(extras[0]&&extras[0].val>1.4){let r=extras[0].r;target[r.id]=Math.min(2.3,extras[0].val*.65)}}let done=pl.chosen.filter(x=>x.path.routes.every(r=>v.owners[r.id]===p)).length;let critical={};for(let x of pl.chosen)for(let r of x.path.routes)if(v.owners[r.id]!==p&&target[r.id]&&!Object.hasOwn(critical,r.id)){let alt=feasible(k,x.t.a,x.t.b,new Set(),me.trains,r.id);critical[r.id]=!alt?2.5:Math.min(2.5,Math.max(0,alt.cost-x.path.cost)*.55)}
let coastTarget=new Set();if(first&&!me.coast&&level!=='easy'){let best=null;for(let a of q.west)for(let b of q.east){let z=feasible(k,a,b,pl.planned,pl.budget);if(z&&(!best||z.cost<best.cost))best=z}if(best&&best.cost<=Math.max(4,pl.chosen.length?6:10))for(let r of best.routes)if(v.owners[r.id]!==p){coastTarget.add(r.id);target[r.id]=(target[r.id]||0)+7/(best.cost+2)}}
let claims=[];for(let a of legal.filter(x=>x.type==='claim')){let r=idx.byId[a.route],w=target[r.id]||0,spend=a.wild*.50+(a.sub||0)*(r.special9?3:2)*.95,point=q.routePoints[r.length]||0;let gain=0;if(w||urgent||first){let own={...v.owners,[r.id]:p};for(let t of ts)if(!C.connected(m,v.owners,p,t.a,t.b)&&C.connected(m,own,p,t.a,t.b))gain+=first?12:t.points*.75;if(first&&coastTarget.has(r.id)&&q.west.some(x=>q.east.some(y=>C.connected(m,own,p,x,y))))gain+=12}let risk=r.tunnel?tunnelRisk(k,a,r):0;let extend=(k.ownDegree[r.a]||k.ownDegree[r.b])?1:0;let val=first?w*3+gain+extend*.7-r.length*.25-spend:w*3.6+point*(q.stations?1.0:.75)+gain+extend*.6-spend+(critical[r.id]||0)*(q.nordic?2.3:1.5);if(q.stations&&!w&&!urgent&&r.length<=2)val-=3;if(!w&&pl.planned.size&&me.trains-r.length<me.trains-pl.budget)val-=first?7:9;if(r.tunnel){val=val*(1-risk)-risk*(urgent?2:7);if(risk>.25&&!urgent&&draws.length)val-=4}if(first&&!w&&!gain)val-=3;if(urgent&&!first)val+=point*.55;if(level==='easy')val-=gain*.6+(critical[r.id]||0)*1.6;claims.push({a,val,r,w,risk,gain})}claims.sort((a,b)=>b.val-a.val);let best=claims[0],st=station(k,legal,ts);if(st&&(!best||st.val>best.val))return st.a;
let replace=legal.find(a=>a.type==='replace-tickets'),ticket=legal.find(a=>a.type==='tickets');if(first&&replace&&(!pl.chosen.length||pl.chosen.every(x=>x.path.cost>(level==='easy'?14:9)))&&(!best||best.val<3))return replace;if(!first&&ticket&&!pl.planned.size&&me.trains>=7&&!urgent&&v.turns>=8){let candidates=m.tickets.filter(t=>t.kind!=='long'&&!me.tickets.includes(t.id));let possible=candidates.map(t=>({t,path:feasible(k,t.a,t.b)})).filter(x=>x.path&&x.path.length<=Math.min(7,me.trains)&&x.path.cost<=9);let free=possible.filter(x=>x.path.length===0).length;if((free>=3||possible.length>=candidates.length*.35)&&(!best||best.val<12)&&me.tickets.length<8)return ticket}
let threshold=first?2.0:4.2;if(level==='easy')threshold+=3.5;if(best&&(best.val>=threshold||urgent&&best.val>0||me.hand.length>=(first?9:15)&&best.val>0||!draws.length))return best.a;
if(draws.length){if(first)return draws[0];let wanted={};for(let [id,w] of Object.entries(target)){let r=idx.byId[id],color=k.preferred[id];if(!color)continue;let miss=k.need[id]||0;if(r.tunnel)miss=Math.max(miss,r.length+2-count[color]-count.wild);if(miss>0)wanted[color]=(wanted[color]||0)+w*(1+(critical[id]||0)*.12)/(1+miss*.35);if(r.ferry&&count.wild<r.ferry)wanted.wild=(wanted.wild||0)+w*.9;if(!q.nordic&&miss>0)wanted.wild=(wanted.wild||0)+w*.20}let maxWant=Math.max(0,...Object.values(wanted));let opts=draws.map(a=>{let c=a.source==='face'?v.face[a.index]:null;let val=c===null?1.15:c==='wild'?(q.nordic?1.1:1.5)+(wanted.wild||0)+maxWant*(q.nordic?.05:.28):.35+(wanted[c]||0)+Math.min(5,count[c])*.24;if(c==='wild'&&!q.nordic&&!v.drawn)val*=.75;if(level==='easy')val=val*.45+(c&&c!=='wild'?count[c]*.15:0);return {a,val}}).sort((a,b)=>b.val-a.val);return opts[0].a}return best?.a||replace||ticket||legal[0]}
function step(s,level='normal'){let p=s.turn;return C.apply(s,choose(C.view(s,p),p,C.legal(s),level),p)}
return {choose,step,context,plan,feasible,tunnelRisk};})();

const meta={id:'ticket-to-ride',name:'티켓 투 라이드 컬렉션',version:'0.9.5',compatVersion:1,net:{guests:3},players:{min:2,max:5},minutes:45,campaign:null,autosave:{schema:1}};
const TTR_ART_COORDS={"usa-2004":{"van":[8,5],"sea":[8,15],"por":[5,24],"sf":[5,48],"los":[10,61],"cal":[23,7],"hel":[23,22],"sal":[22,42],"las":[17,53],"pho":[23,62],"win":[47,7],"dul":[60,24],"oma":[47,40],"den":[34,43],"kan":[49,49],"okl":[47,61],"sant":[33,56],"elp":[33,71],"dal":[49,72],"hou":[52,79],"sau":[73,23],"chi":[65,40],"stl":[61,50],"lit":[59,65],"no":[64,80],"tor":[82,29],"pit":[80,39],"nas":[69,56],"atl":[77,67],"mon":[91,20],"bos":[95,30],"ny":[91,38],"was":[87,48],"ral":[85,59],"cha":[83,69],"mia":[83,93]},"europe-2005":{"edi":[20,22],"lon":[25,40],"die":[22,50],"bre":[12,53],"par":[26,54],"pam":[20,68],"mad":[10,77],"lis":[3,84],"cad":[10,91],"bar":[21,79],"ams":[33,42],"bru":[32,48],"ess":[39,43],"fra":[38,52],"muc":[43,58],"zur":[36,62],"mar":[30,70],"ven":[45,69],"rom":[45,83],"bri":[48,88],"pal":[41,95],"sto":[52,27],"kob":[43,35],"ber":[48,43],"wie":[49,57],"bud":[57,62],"zag":[50,68],"sar":[56,75],"sof":[64,81],"ath":[61,94],"rig":[66,30],"dan":[57,40],"wil":[72,38],"war":[62,48],"buc":[67,68],"con":[69,85],"ang":[82,88],"smy":[72,94],"pet":[76,17],"mos":[92,30],"smo":[83,43],"kyi":[76,54],"kha":[85,57],"ros":[91,64],"sev":[79,71],"soc":[90,73],"erz":[93,84]},"nordic-2007":{"hon":[69,5],"kir":[81,8],"mur":[94,14],"tro":[58,12],"nar":[46,19],"kiru":[59,22],"rov":[73,24],"bod":[56,31],"tor":[67,32],"oul":[69,39],"kaj":[82,40],"lie":[89,45],"kuo":[78,48],"ima":[89,54],"moi":[37,33],"ume":[48,48],"vaa":[62,51],"ost":[37,48],"sun":[44,55],"trd":[23,48],"and":[17,55],"lil":[25,61],"ber":[7,62],"sta":[9,67],"kri":[17,67],"osl":[28,68],"ore":[33,72],"got":[28,77],"sto":[45,62],"nor":[41,71],"kar":[36,81],"alb":[12,73],"aar":[13,80],"kob":[23,85],"tam":[71,56],"lah":[82,59],"tur":[64,63],"hel":[75,65],"tal":[76,70]},"first-journey-us":{"sea":[6,12],"sf":[4,47],"los":[9,64],"cal":[25,8],"hel":[26,22],"sal":[23,43],"alb":[34,65],"den":[35,46],"win":[46,8],"dul":[58,24],"kan":[49,49],"dal":[48,73],"chi":[65,42],"mon":[90,20],"ny":[91,38],"was":[87,50],"atl":[77,68],"no":[60,82],"mia":[82,95]}};
const TTR_KO={"usa-2004":{"van":"밴쿠버","sea":"시애틀","por":"포틀랜드","sf":"샌프란시스코","los":"로스앤젤레스","cal":"캘거리","hel":"헬레나","sal":"솔트레이크시티","las":"라스베이거스","pho":"피닉스","win":"위니펙","dul":"덜루스","oma":"오마하","den":"덴버","kan":"캔자스시티","okl":"오클라호마시티","sant":"샌타페이","elp":"엘패소","dal":"댈러스","hou":"휴스턴","sau":"수세인트마리","chi":"시카고","stl":"세인트루이스","lit":"리틀록","no":"뉴올리언스","tor":"토론토","pit":"피츠버그","nas":"내슈빌","atl":"애틀랜타","mon":"몬트리올","bos":"보스턴","ny":"뉴욕","was":"워싱턴","ral":"롤리","cha":"찰스턴","mia":"마이애미"},"europe-2005":{"edi":"에든버러","lon":"런던","die":"디에프","bre":"브레스트","par":"파리","pam":"팜플로나","mad":"마드리드","lis":"리스본","cad":"카디스","bar":"바르셀로나","ams":"암스테르담","bru":"브뤼셀","ess":"에센","fra":"프랑크푸르트","muc":"뮌헨","zur":"취리히","mar":"마르세유","ven":"베네치아","rom":"로마","bri":"브린디시","pal":"팔레르모","sto":"스톡홀름","kob":"코펜하겐","ber":"베를린","wie":"빈","bud":"부다페스트","zag":"자그레브","sar":"사라예보","sof":"소피아","ath":"아테네","rig":"리가","dan":"단치히","wil":"빌노","war":"바르샤바","buc":"부쿠레슈티","con":"콘스탄티노플","ang":"앙카라","smy":"스미르나","pet":"페트로그라드","mos":"모스크바","smo":"스몰렌스크","kyi":"키이우","kha":"하르키우","ros":"로스토프","sev":"세바스토폴","soc":"소치","erz":"에르주룸"},"nordic-2007":{"hon":"호닝스보그","kir":"시르케네스","mur":"무르만스크","tro":"트롬쇠","nar":"나르비크","kiru":"키루나","rov":"로바니에미","bod":"보덴","tor":"토르니오","oul":"오울루","kaj":"카야니","lie":"리에크사","kuo":"쿠오피오","ima":"이마트라","moi":"모이라나","ume":"우메오","vaa":"바사","ost":"외스테르순드","sun":"순스발","trd":"트론헤임","and":"온달스네스","lil":"릴레함메르","ber":"베르겐","sta":"스타방에르","kri":"크리스티안산","osl":"오슬로","ore":"외레브로","got":"예테보리","sto":"스톡홀름","nor":"노르셰핑","kar":"칼스크로나","alb":"올보르","aar":"오르후스","kob":"코펜하겐","tam":"탐페레","lah":"라흐티","tur":"투르쿠","hel":"헬싱키","tal":"탈린"},"first-journey-us":{"van":"밴쿠버","sea":"시애틀","por":"포틀랜드","sf":"샌프란시스코","los":"로스앤젤레스","cal":"캘거리","hel":"헬레나","sal":"솔트레이크시티","las":"라스베이거스","pho":"피닉스","win":"위니펙","dul":"덜루스","oma":"오마하","den":"덴버","kan":"캔자스시티","okl":"오클라호마시티","sant":"샌타페이","elp":"엘패소","dal":"댈러스","hou":"휴스턴","sau":"수세인트마리","chi":"시카고","stl":"세인트루이스","lit":"리틀록","no":"뉴올리언스","tor":"토론토","pit":"피츠버그","nas":"내슈빌","atl":"애틀랜타","mon":"몬트리올","bos":"보스턴","ny":"뉴욕","was":"워싱턴","ral":"롤리","cha":"찰스턴","mia":"마이애미","alb":"앨버커키"}};
function ttrCityKo(map,id){return TTR_KO[map.id]?.[id]||map.cities[id]?.name||id}
function ttrLayout(map,w,h,withArt){
 const first=!!map.rules.firstJourney,cityR=first?7:5.7,trackH=first?11.8:9.1,fs=first?15:12.8,TAU=2*Math.PI;
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const points=Object.values(map.cities).map(c=>{let p=withArt&&TTR_ART_COORDS[map.id]?.[c.id];return {...c,x:p?p[0]*w/100:c.x*w/(map.width||870),y:p?p[1]*h/100:c.y*h/(map.height||565),ko:ttrCityKo(map,c.id)}});
 const byId=Object.fromEntries(points.map(p=>[p.id,p])),ports={};
 for(const p of points){
  let edges=map.routes.filter(r=>r.a===p.id||r.b===p.id).map(r=>{let other=byId[r.a===p.id?r.b:r.a],sign=r.a===p.id?1:-1,ang=Math.atan2(other.y-p.y,other.x-p.x);let delta=r.lanes>1?sign*(r.lane-(r.lanes-1)/2)*.32:0;return {id:r.id,angle:(ang+delta+TAU)%TAU,d:distance(p,other)}});
  edges.sort((a,b)=>a.angle-b.angle||a.id.localeCompare(b.id));let n=edges.length;
  if(!n)continue;
  // Unwrap at the largest gap, then fan neighbouring route ports apart.
  let cut=0,big=-1;for(let i=0;i<n;i++){let g=(edges[(i+1)%n].angle-edges[i].angle+TAU)%TAU;if(g>big){big=g;cut=(i+1)%n}}
  edges=edges.slice(cut).concat(edges.slice(0,cut));let desired=edges.map((e,i)=>e.angle+(i&&e.angle<edges[0].angle?TAU:0)),angles=desired.slice(),sep=Math.min(.44,TAU/n*.78);
  for(let pass=0;pass<48;pass++){for(let i=0;i<n;i++)angles[i]+=(desired[i]-angles[i])*.10;for(let i=0;i<n-1;i++){let deficit=sep-(angles[i+1]-angles[i]);if(deficit>0){angles[i]-=deficit*.5;angles[i+1]+=deficit*.5}}if(n>1){let deficit=sep-(angles[0]+TAU-angles[n-1]);if(deficit>0){angles[n-1]-=deficit*.5;angles[0]+=deficit*.5}}}
  edges.forEach((e,i)=>{ports[p.id+':'+e.id]={a:angles[i],radius:Math.min(cityR+8+Math.max(0,n-5)*.65,e.d*.23)}});
 }
 function rect(x,y,sw,sh,ang){let c=Math.cos(ang),s=Math.sin(ang);return{x,y,sw,sh,ang,c,s,hx:Math.abs(c)*sw/2+Math.abs(s)*sh/2,hy:Math.abs(s)*sw/2+Math.abs(c)*sh/2}}
 function overlap(a,b){let dx=b.x-a.x,dy=b.y-a.y;if(Math.abs(dx)>=a.hx+b.hx||Math.abs(dy)>=a.hy+b.hy)return 0;let min=Infinity;for(const [x,y] of [[a.c,a.s],[-a.s,a.c],[b.c,b.s],[-b.s,b.c]]){let ra=(Math.abs(x*a.c+y*a.s)*a.sw+Math.abs(-x*a.s+y*a.c)*a.sh)/2,rb=(Math.abs(x*b.c+y*b.s)*b.sw+Math.abs(-x*b.s+y*b.c)*b.sh)/2,pen=ra+rb-Math.abs(dx*x+dy*y);if(pen<=0)return 0;min=Math.min(min,pen)}return min}
 const cityBoxes=points.map(p=>({id:p.id,...rect(p.x,p.y,2*(cityR+2),2*(cityR+2),0)}));
 function candidate(r,bend){
  let a=byId[r.a],b=byId[r.b],d=Math.max(1,distance(a,b)),pa=ports[a.id+':'+r.id],pb=ports[b.id+':'+r.id],va={x:Math.cos(pa.a),y:Math.sin(pa.a)},vb={x:Math.cos(pb.a),y:Math.sin(pb.a)},nx=-(b.y-a.y)/d,ny=(b.x-a.x)/d;
  let A={x:a.x+va.x*pa.radius,y:a.y+va.y*pa.radius},B={x:b.x+vb.x*pb.radius,y:b.y+vb.y*pb.radius},handle=clamp(d*.28,9,55),C={x:A.x+va.x*handle,y:A.y+va.y*handle},D={x:B.x+vb.x*handle,y:B.y+vb.y*handle};
  function at(t){let z=1-t,bump=16*t*t*z*z*bend;return{x:z*z*z*A.x+3*z*z*t*C.x+3*z*t*t*D.x+t*t*t*B.x+nx*bump,y:z*z*z*A.y+3*z*z*t*C.y+3*z*t*t*D.y+t*t*t*B.y+ny*bump}}
  let samples=[{...at(0),len:0}];for(let i=1;i<=32;i++){let p=at(i/32),q=samples[i-1];samples.push({...p,len:q.len+distance(p,q)})}
  let total=samples[32].len,gap=total/r.length,slots=[],sw=Math.max(1,Math.min(first?44:34,gap*.79)),sh=Math.max(3,Math.min(trackH,gap*.65));
  for(let i=0;i<r.length;i++){let target=(i+.5)*gap,j=1;while(j<32&&samples[j].len<target)j++;let p=samples[j-1],q=samples[j],f=(target-p.len)/Math.max(.001,q.len-p.len);slots.push(rect(p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f,sw,sh,Math.atan2(q.y-p.y,q.x-p.x)))}
  return {r,a,b,bend,samples,slots,sw,sh,path:'M '+a.x+' '+a.y+' L '+samples.map(p=>p.x.toFixed(2)+' '+p.y.toFixed(2)).join(' L ')+' L '+b.x+' '+b.y};
 }
 function cost(c,others){let result=Math.abs(c.bend)*.035;for(let q of c.slots){if(q.x-q.hx<1||q.x+q.hx>w-1||q.y-q.hy<1||q.y+q.hy>h-1)result+=50;for(let b of cityBoxes)result+=overlap(q,b)*18;for(let other of others){if(!other||other.r.id===c.r.id)continue;for(let z of other.slots){let v=overlap(q,z);if(v)result+=8+v*v*1.6}}}return result}
 const routes=map.routes.map(r=>candidate(r,0));const order=routes.map((v,i)=>i).sort((i,j)=>routes[i].r.length-routes[j].r.length||distance(routes[i].a,routes[i].b)-distance(routes[j].a,routes[j].b));
 for(let pass=0;pass<2;pass++)for(let idx of (pass?order.slice().reverse():order)){let cur=routes[idx],best=cur,score=cost(cur,routes),limit=Math.min(46,distance(cur.a,cur.b)*.36);if(score<.01)continue;for(let k of [-1,1,-.66,.66,-.33,.33,0]){let c=candidate(cur.r,limit*k),v=cost(c,routes);if(v<score-.001){best=c;score=v}}routes[idx]=best}
 // Shrink only the remaining colliding slots, not the entire map.
 for(let pass=0;pass<3;pass++)for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++)for(let a of routes[i].slots)for(let b of routes[j].slots){if(overlap(a,b)>1){for(let q of [a,b]){let z=rect(q.x,q.y,Math.max(2,q.sw*.88),Math.max(3,q.sh*.90),q.ang);Object.assign(q,z)}}}
 const placed=[],allSlots=routes.flatMap(r=>r.slots),labels={};
 for(let p of points){const lw=Math.max(fs*2.1,[...p.ko].length*fs*.96+6),lh=fs+4;let best,score=Infinity;
  for(let radius of [0,8,16,27,40,55])for(let angle of [-Math.PI/2,Math.PI/2,0,Math.PI,-Math.PI/4,-3*Math.PI/4,Math.PI/4,3*Math.PI/4]){let dx=Math.cos(angle),dy=Math.sin(angle),rr=cityR+4+radius+Math.abs(dx)*lw/2+Math.abs(dy)*lh/2,x=clamp(p.x+dx*rr,lw/2+1,w-lw/2-1),y=clamp(p.y+dy*rr,lh/2+1,h-lh/2-1),q=rect(x,y,lw,lh,0);let v=radius*.22+distance(p,q)*.025;for(let a of placed)v+=overlap(q,a)*70;for(let a of cityBoxes)v+=overlap(q,a)*65;for(let a of allSlots)v+=overlap(q,a)*9;if(v<score){best=q;score=v}}
  labels[p.id]=best;placed.push(best);
 }
 let intersections=0,labelOverlaps=0,cityOverlaps=0;for(let i=0;i<routes.length;i++)for(let j=i+1;j<routes.length;j++)for(let a of routes[i].slots)for(let b of routes[j].slots)if(overlap(a,b)>1)intersections++;for(let i=0;i<placed.length;i++){for(let j=i+1;j<placed.length;j++)if(overlap(placed[i],placed[j])>1)labelOverlaps++;for(let b of cityBoxes)if(overlap(placed[i],b)>1)cityOverlaps++}
 return{points,routes,labels,fs,cityR,stats:{intersections,labelOverlaps,cityOverlaps}};
}
const mapIds=Object.keys(TTR_MAPS);
function validMaps(n){return mapIds.filter(id=>TTR_MAPS[id].rules.minPlayers<=n&&n<=TTR_MAPS[id].rules.maxPlayers)}
function newGame({players,options={},rng}){const n=players.length,id=options.mapId||'usa-2004';if(!validMaps(n).includes(id))throw Error('판본 인원 불일치');return TTRCore.create(id,n,rng.int(4294967296))}
function legalMoves(s){if(s.phase==='setup'||s.phase==='tickets'){let q=TTRCore.rules(s),min=Math.min(s.pending.length,s.phase==='setup'?q.initialKeep:q.ticketKeep),a=[];for(let i=0;i<(1<<s.pending.length);i++){let ids=s.pending.filter((_,k)=>i&(1<<k));if(ids.length>=min)a.push({type:'keep',ids})}return a}return TTRCore.legal(s)}
function sameMove(a,b){if(a.type!==b.type)return false;if(a.type==='keep')return a.ids.length===b.ids.length&&a.ids.every(x=>b.ids.includes(x));return ['route','color','wild','sub','source','index','city'].every(k=>(a[k]??(k==='sub'?0:null))===(b[k]??(k==='sub'?0:null)))}
function botChoose(s,traits={},rng,{seat=s.turn}={}){let legal=legalMoves(s);if(!legal.length)return {move:null,reason:'ended'};if(traits.random)return {move:rng.pick(legal),reason:'random'};let skill=traits.skill??5,risk=traits.risk??5,agg=traits.aggression??5,pat=traits.patience??5;let level=skill<=3?'easy':s.mapId==='europe-2005'?'baseline':skill>=6?'normal':'baseline';let v=TTRCore.view(s,seat),a=TTRAdvanced.choose(v,seat,TTRCore.legal(s),level);let found=legal.find(x=>sameMove(x,a))||legal[0];if(s.phase==='action'&&!s.drawn){let draw=legal.find(x=>x.type==='draw'&&x.source==='deck');let r=found.type==='claim'?TTRCore.map(s).routes.find(r=>r.id===found.route):null;if(r?.tunnel&&risk<=3&&draw&&s.players[seat].hand.length<14&&s.final===null){let hand=v.players[seat].hand,extra=hand.filter(c=>c===found.color||c==='wild').length-r.length;if(extra<2&&rng.next()<(4-risk)*.12+(pat-5)*.02)found=draw}else if(found.type==='draw'&&agg>=8&&s.final===null&&v.players[seat].hand.length>=7&&rng.next()<(agg-7)*.07){let rts=TTRCore.map(s).routes;let candidates=legal.filter(x=>x.type==='claim'&&x.wild<=1&&!(x.sub||0)&&!rts.find(r=>r.id===x.route).tunnel&&rts.find(r=>r.id===x.route).length>=3);if(candidates.length)found=candidates.sort((a,b)=>rts.find(r=>r.id===b.route).length-rts.find(r=>r.id===a.route).length)[0]}}return {move:found,reason:found.type}}
function result(s){if(!s.result)return null;let rank=0;let ranking=s.result.ranking.map((p,i)=>{let prev=s.result.ranking[i-1];if(i===0)rank=1;else if(s.result.winners.includes(p.player))rank=1;else if(prev.total!==p.total||s.result.winners.includes(prev.player))rank=i+1;return {seat:p.player,rank,score:p.total}});return {ranking,summary:TTRCore.map(s).name,detail:{mapId:s.mapId,reason:s.result.reason}}}
// Explicit allowlist: no RNG, deck contents, other hands, pending tickets, or discarded ticket IDs.
function viewFor(s,seat){if(!Number.isInteger(seat)||!s.players[seat])throw Error('좌석 오류');const own=s.turn===seat;return JSON.parse(JSON.stringify({mapId:s.mapId,turn:s.turn,phase:s.phase,drawn:s.drawn,owners:s.owners,stations:s.stations,face:s.face,deckCount:s.deck.length+s.discard.length,ticketCount:s.ticketDeck.length,final:s.final,turns:s.turns,log:s.log,pending:own?s.pending:[],tunnel:s.tunnel?{route:s.tunnel.route,color:s.tunnel.color,allWild:s.tunnel.allWild,extra:s.tunnel.extra,revealed:s.tunnel.revealed}:null,players:s.players.map((p,i)=>i===seat?{hand:p.hand,tickets:p.tickets,trains:p.trains,score:p.score,completed:p.completed,coast:p.coast,handCount:p.hand.length,ticketCount:p.tickets.length}:{trains:p.trains,score:p.score,handCount:p.hand.length,ticketCount:p.tickets.length}),moves:own?legalMoves(s):[],result:s.phase==='ended'?s.result:null}));}
const actionKeys={keep:['ids'],draw:['source','index'],claim:['route','color','wild','sub','extra','pay'],station:['city','color','wild'],'tunnel-pay':['wild'],'tunnel-cancel':[],tickets:[],'replace-tickets':[],pass:[]};
function remoteMoveOK(s,seat,a){if(!s||s.phase==='ended'||s.turn!==seat||!Number.isInteger(seat)||!s.players[seat]||!a||typeof a!=='object'||Array.isArray(a)||!Object.hasOwn(actionKeys,a.type)||Object.keys(a).some(k=>k!=='type'&&!actionKeys[a.type].includes(k)))return false;try{if(JSON.stringify(a).length>4000)return false;if(a.type==='keep'&&(!Array.isArray(a.ids)||a.ids.some(x=>typeof x!=='string')))return false;if(a.type==='draw'&&!(a.source==='deck'&&a.index===undefined||a.source==='face'&&Number.isInteger(a.index)))return false;if(a.type==='claim'||a.type==='station'){if(typeof a.color!=='string'||!Number.isInteger(a.wild)||a.wild<0)return false;if(a.type==='claim'){if(typeof a.route!=='string'||a.sub!==undefined&&(!Number.isInteger(a.sub)||a.sub<0))return false;if(a.extra!==undefined&&(!Array.isArray(a.extra)||a.extra.some(x=>typeof x!=='string')))return false;if(a.pay!==undefined&&(!Array.isArray(a.pay)||!legalMoves(s).some(x=>JSON.stringify(x)===JSON.stringify(a))))return false;}else if(typeof a.city!=='string')return false;}if(a.type==='tunnel-pay'&&(!Number.isInteger(a.wild)||a.wild<0))return false;TTRCore.apply(JSON.parse(JSON.stringify(s)),a,seat);return true;}catch{return false;}}
const game={meta,newGame,viewFor,remoteMoveOK,currentSeat:s=>s.turn,isOver:s=>s.phase==='ended',legalMoves,applyMove:(s,a,rng)=>TTRCore.apply(s,a,s.turn),botChoose,result,mount};
export default game;
export {TTRCore,TTR_MAPS,validMaps,viewFor,remoteMoveOK};

function mount(container,ctx){const root=document.createElement("section");root.className="g-ticket-to-ride";const style=document.createElement("style");style.textContent=".g-ticket-to-ride{--ink:#f2e8d0;--muted:#c0bba5;--gold:#d8b878;--surface:#303a33;--border:#746b53;--paper:#e9dfc2;--bg:#202923; color-scheme:dark}\n.g-ticket-to-ride *{box-sizing:border-box}\n.g-ticket-to-ride [hidden]{display:none!important}\n.g-ticket-to-ride{margin:0;color:var(--ink);font:14px/1.4 var(--fk,system-ui);background:radial-gradient(ellipse at 40% 0,#3c4739,#202923 70%);min-height:100dvh}\n.g-ticket-to-ride button,.g-ticket-to-ride select{font:inherit;color:inherit;background:#3e493c;border:1px solid #827357;padding:9px 12px;border-radius:5px;cursor:pointer}\n.g-ticket-to-ride button:hover:not(:disabled){background:#58634b}\n.g-ticket-to-ride button:focus-visible,.g-ticket-to-ride select:focus-visible{outline:2px solid #f4cb79;outline-offset:2px}\n.g-ticket-to-ride button:disabled{opacity:.42;cursor:default}\n.g-ticket-to-ride header{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-bottom:1px solid #6b6149;background:#263128}\n.g-ticket-to-ride h1{font:700 clamp(20px,2vw,29px)/1 var(--fd,serif);letter-spacing:.08em;color:#e6c68d;margin:0;text-transform:uppercase}\n.g-ticket-to-ride header .brand small{display:block;color:#b8b29d;letter-spacing:.18em;font-size:9px;margin-top:5px}\n.g-ticket-to-ride .settings{display:flex;gap:6px;align-items:center;min-width:0}\n.g-ticket-to-ride .settings select{max-width:230px}\n.g-ticket-to-ride .primary{background:#d6b675;color:#302718;border:1px solid #e7cf9b;font-weight:800}\n.g-ticket-to-ride .primary:hover:not(:disabled){background:#ebd09a}\n.g-ticket-to-ride .layout{padding:10px 14px 14px;display:grid;grid-template-columns:minmax(0,1fr) minmax(280px,330px);grid-template-rows:auto auto minmax(0,1fr) auto;gap:9px;max-width:2200px;margin:auto;min-height:calc(100dvh - 73px)}\n.g-ticket-to-ride .players{grid-column:1/-1;display:flex;gap:7px;min-width:0}\n.g-ticket-to-ride .player{flex:1;min-width:0;border:1px solid #766c53;border-left:5px solid var(--p);background:linear-gradient(120deg,#384639,#303c32);border-radius:6px;padding:7px 10px;white-space:normal}\n.g-ticket-to-ride .player b{color:#fff2d0}\n.g-ticket-to-ride .active{border-color:#e0c17e;box-shadow:inset 0 0 0 1px #e0c17e}\n.g-ticket-to-ride .status{grid-column:1/-1;display:flex;align-items:center;gap:8px;min-height:30px;color:#f1d296;font-weight:700;letter-spacing:.025em;padding:4px 9px;border-left:3px solid #c5a263;background:#29352c}\n.g-ticket-to-ride .status button{padding:4px 8px}\n.g-ticket-to-ride .mapwrap{grid-column:1;grid-row:3;min-width:0;display:flex;flex-direction:column;background:#151d18;border:1px solid #a08a5f;border-radius:8px;overflow:hidden;box-shadow:0 5px 18px #0004}\n.g-ticket-to-ride .mapbar{display:flex;align-items:center;gap:5px;padding:5px 8px;background:#354033;border-bottom:1px solid #817151}\n.g-ticket-to-ride .mapbar strong{font:700 12px var(--fd,serif);letter-spacing:.1em;color:var(--gold);margin-right:auto}\n.g-ticket-to-ride .mapbar button{padding:4px 9px;min-height:32px;min-width:34px}\n.g-ticket-to-ride .mapbar #zoomlabel{font-variant-numeric:tabular-nums;min-width:40px;text-align:center}\n.g-ticket-to-ride .board{position:relative;min-height:300px;flex:1;background:#dbd0ae;overflow:hidden;display:flex;align-items:center;justify-content:center}\n.g-ticket-to-ride .board svg{display:block;width:100%;height:100%;min-height:0;touch-action:none;user-select:none;cursor:grab}\n.g-ticket-to-ride .board svg:active{cursor:grabbing}\n.g-ticket-to-ride .mapfoot{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:5px 8px;background:#354033;color:var(--muted);font-size:11px}\n.g-ticket-to-ride .mapfoot button{padding:3px 7px;max-width:65%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px}\n.g-ticket-to-ride .citylabel{font-size:11px;font-weight:800;paint-order:stroke;stroke:#f1e5c8;stroke-width:3.1px;fill:#3b3326;pointer-events:none}\n.g-ticket-to-ride .citylabel.marked{fill:#8b410b;stroke:#fff1b1;stroke-width:4px}\n.g-ticket-to-ride .citydot{stroke:#5c5037;stroke-width:1.8;cursor:pointer}\n.g-ticket-to-ride .routehit{cursor:pointer}\n.g-ticket-to-ride .routehit:focus{outline:none}\n.g-ticket-to-ride .routehit:focus .segment,.g-ticket-to-ride .routehit.selected .segment{stroke:#fff6b5;stroke-width:3.8;filter:drop-shadow(0 0 1px #8e5305)}\n.g-ticket-to-ride .routehit.latest .segment{stroke:#ffce50;stroke-width:2.6}\n.g-ticket-to-ride .routehit.eligible:hover .segment{stroke:#fff7c8;stroke-width:2.8}\n.g-ticket-to-ride .desk{grid-column:1;grid-row:4;display:grid;grid-template-columns: minmax(0,1fr) minmax(0,1.3fr);gap:9px;min-width:0}\n.g-ticket-to-ride .panel{background:linear-gradient(145deg,#354237,#2b382e);border:1px solid #72674e;border-radius:7px;padding:9px;min-width:0}\n.g-ticket-to-ride .panelhead{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:7px;font-size:12px;font-weight:800;color:var(--gold);letter-spacing:.04em}\n.g-ticket-to-ride .market,.g-ticket-to-ride .hand{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:5px}\n.g-ticket-to-ride .hand{grid-template-columns:repeat(9,minmax(0,1fr))}\n.g-ticket-to-ride .card{background:var(--c);color:var(--ink,#111);border:1px solid #f4e3bb;box-shadow:inset 0 0 0 2px #30281335,0 2px 3px #0004;padding:5px 2px;min-width:0;min-height:47px;font-size:11px;text-align:center;font-weight:800;line-height:1.15;border-radius:5px;overflow:hidden}\n.g-ticket-to-ride .card:hover:not(:disabled){background:var(--c);filter:brightness(1.13)}\n.g-ticket-to-ride .market .card:disabled{opacity:.42}\n.g-ticket-to-ride .hand .card:disabled{opacity:1;cursor:default}\n.g-ticket-to-ride .hand .card strong{display:block;font:700 21px var(--fd,serif);line-height:1.1;margin-top:4px}\n.g-ticket-to-ride #deck{background:repeating-linear-gradient(45deg,#6b4f31 0 7px,#775b39 7px 14px);border:1px solid #ddbd7d;color:#fff0d0;padding:4px;font-size:11px;font-weight:800;min-height:47px}\n.g-ticket-to-ride .market:has(> #deck:only-child){grid-template-columns:1fr}\n.g-ticket-to-ride .hand:has(> :nth-child(7):last-child){grid-template-columns:repeat(7,minmax(0,1fr))}\n.g-ticket-to-ride .sidebar{grid-column:2;grid-row:3/5;display:flex;flex-direction:column;gap:7px;min-height:0;min-width:0}\n.g-ticket-to-ride .sidebar .panel{flex:1;overflow:auto}\n.g-ticket-to-ride .tabs{display:flex;gap:4px;margin-bottom:8px}\n.g-ticket-to-ride .tabs button{flex:1;padding:7px 4px;font-size:12px}\n.g-ticket-to-ride .tabs button[aria-pressed=true]{color:#241f16;background:var(--gold);font-weight:800}\n.g-ticket-to-ride .ticket{display:flex;align-items:center;gap:7px;width:100%;margin:5px 0;background:#e7d9b8;color:#332e23;border:1px solid #bdab80;border-radius:4px;padding:9px 7px;text-align:left;font-size:12px;line-height:1.25;overflow-wrap:anywhere}\n.g-ticket-to-ride .ticket span:nth-child(2){flex:1;min-width:0}\n.g-ticket-to-ride .ticket:hover:not(:disabled){background:#f2e4c4}\n.g-ticket-to-ride .ticket b{font:700 16px var(--fd,serif);min-width:22px;text-align:right}\n.g-ticket-to-ride .ticket.done{border-left:4px solid #709a57}\n.g-ticket-to-ride .ticket.picked{outline:2px solid #e5b85f;outline-offset:1px}\n.g-ticket-to-ride .tickstate{font-size:15px;color:#665a40}\n.g-ticket-to-ride .done .tickstate{color:#456d3b}\n.g-ticket-to-ride #drawtickets{width:100%;margin-top:8px;font-weight:700}\n.g-ticket-to-ride #log{display:grid;gap:4px;font-size:12px}\n.g-ticket-to-ride #log div{padding:5px 6px;border-bottom:1px solid #5a604b;color:#ddd5bf}\n.g-ticket-to-ride .muted{font-size:11px;color:var(--muted)}\n.g-ticket-to-ride #result{white-space:pre-line;line-height:1.65;font-size:12px}\n.g-ticket-to-ride dialog{border:1px solid #b49b67;border-radius:9px;background:#303e33;color:var(--ink);padding:15px;width:min(94vw,520px);max-height:85dvh;overflow:auto;box-shadow:0 16px 80px #0009}\n.g-ticket-to-ride dialog::backdrop{background:#151914b8;backdrop-filter:blur(2px)}\n.g-ticket-to-ride dialog h2{font:700 21px var(--fd,serif);color:var(--gold);margin:0 0 12px}\n.g-ticket-to-ride dialog .dialogtop{display:flex;justify-content:space-between;align-items:start;gap:8px}\n.g-ticket-to-ride dialog button:not(.ticket){margin:4px 4px 4px 0}\n.g-ticket-to-ride dialog #keep{width:100%;background:var(--gold);color:#302718;font-weight:800}\n.g-ticket-to-ride dialog .ticket{font-size:14px}\n.g-ticket-to-ride dialog input{accent-color:#887139;width:19px;height:19px;flex-shrink:0}\n.g-ticket-to-ride #claim>button,.g-ticket-to-ride #stationpay>button,.g-ticket-to-ride #tunnel>button{display:inline-block}\n.g-ticket-to-ride #stationcity{max-width:100%;width:100%}\n.g-ticket-to-ride hr{border:0;border-top:1px solid #847659;margin:9px 0}\n@media(min-width:901px) and (min-height:700px){.g-ticket-to-ride .layout{height:calc(100dvh - 73px);min-height:0}\n.g-ticket-to-ride .board{min-height:0}\n.g-ticket-to-ride .sidebar .panel{min-height:0}\n.g-ticket-to-ride .desk{align-items:stretch}}\n@media(max-width:900px){.g-ticket-to-ride header{padding:9px 10px;display:grid;gap:7px}\n.g-ticket-to-ride h1{font-size:20px}\n.g-ticket-to-ride header .brand small{display:inline;margin-left:6px;font-size:9px;letter-spacing:.08em}\n.g-ticket-to-ride .settings{width:100%;display:grid;grid-template-columns:minmax(0,1.3fr) 48px minmax(0,1fr) auto;gap:4px}\n.g-ticket-to-ride .settings select,.g-ticket-to-ride .settings button{width:100%;min-width:0;font-size:11px;padding:7px 4px}\n.g-ticket-to-ride .layout{padding:6px;display:flex;flex-direction:column;gap:6px;min-height:0}\n.g-ticket-to-ride .players{gap:3px;overflow:auto}\n.g-ticket-to-ride .player{padding:5px 4px;border-left-width:3px;font-size:10px;line-height:1.4;min-width:58px}\n.g-ticket-to-ride .status{font-size:12px;min-height:25px;padding:3px 6px}\n.g-ticket-to-ride .mapbar{padding:4px 5px;gap:4px}\n.g-ticket-to-ride .mapbar strong{font-size:10px;letter-spacing:.04em}\n.g-ticket-to-ride .mapbar button{padding:3px 7px;font-size:12px;min-height:30px;min-width:29px}\n.g-ticket-to-ride .mapbar #zoomlabel{font-size:10px;min-width:30px}\n.g-ticket-to-ride .board{height:clamp(210px,calc((100vw - 14px) * var(--map-ratio, .65)),42dvh);min-height:0;flex:none}\n.g-ticket-to-ride .mapfoot{font-size:10px;padding:4px 5px}\n.g-ticket-to-ride .desk{display:flex;flex-direction:column;gap:5px}\n.g-ticket-to-ride .desk .panel{padding:6px}\n.g-ticket-to-ride .panelhead{margin-bottom:4px;font-size:11px}\n.g-ticket-to-ride .market,.g-ticket-to-ride .hand{gap:3px}\n.g-ticket-to-ride .card,.g-ticket-to-ride #deck{min-height:36px;font-size:10px;padding:3px 1px}\n.g-ticket-to-ride .hand .card strong{font-size:17px;margin-top:2px}\n.g-ticket-to-ride .sidebar{gap:5px}\n.g-ticket-to-ride .sidebar .panel{overflow:visible;padding:7px}\n.g-ticket-to-ride .ticket{padding:7px;font-size:12px}\n.g-ticket-to-ride .tabs{margin-bottom:4px}\n.g-ticket-to-ride .tabs button{padding:6px}\n.g-ticket-to-ride .mapfoot span{white-space:nowrap}\n.g-ticket-to-ride .sidebar .panel #tickets{max-height:220px;overflow:auto}}\n@media(max-width:365px){.g-ticket-to-ride .mapfoot span{display:none}\n.g-ticket-to-ride .hand .card{font-size:9px}\n.g-ticket-to-ride .settings select,.g-ticket-to-ride .settings button{font-size:10px}\n.g-ticket-to-ride .mapbar strong{display:none}\n.g-ticket-to-ride .mapbar #fit{margin-left:auto}}\n@media(min-width:901px){.g-ticket-to-ride #ticketPane[hidden],.g-ticket-to-ride #logPane[hidden]{display:block!important}\n.g-ticket-to-ride .tabs #tabLog{display:none}\n.g-ticket-to-ride .tabs #tabTickets{cursor:default;pointer-events:none}\n.g-ticket-to-ride .desktoplogtitle{display:block;font-size:12px;color:var(--gold);margin:17px 0 6px;padding-top:10px;border-top:1px solid #75694e;font-weight:800}\n.g-ticket-to-ride #log{max-height:235px;overflow:auto}}\n@media(max-width:900px){.g-ticket-to-ride .desktoplogtitle{display:none}}\n.g-ticket-to-ride{min-height:0!important;max-width:none;width:100%;overflow:hidden}.g-ticket-to-ride .layout{min-height:0;height:auto}.g-ticket-to-ride .mapwrap{min-height:400px}.g-ticket-to-ride .settings{display:flex;flex-wrap:wrap;justify-content:center;padding:14px}.g-ticket-to-ride .settings select{max-width:100%;width:auto}.g-ticket-to-ride .player .ttr-avatar{display:inline-flex;vertical-align:middle;margin-right:4px}.g-ticket-to-ride .player .ttr-speech{display:block;font-size:11px;color:#f1d296;white-space:normal;overflow-wrap:anywhere}.g-ticket-to-ride .card{position:relative}.g-ticket-to-ride .panel,.g-ticket-to-ride .mapwrap{isolation:isolate}.g-ticket-to-ride .ttr-choose{padding:22px;text-align:center}.g-ticket-to-ride .ttr-choose button{min-height:44px}.g-ticket-to-ride .ttr-map-name{color:var(--gold);padding:5px 10px;text-align:center;font-weight:700}@media(max-width:900px){.g-ticket-to-ride .mapwrap{min-height:0}.g-ticket-to-ride .ttr-avatar{max-width:26px}.g-ticket-to-ride .player{min-width:70px}}@media(min-width:901px){.g-ticket-to-ride .layout{height:calc(100dvh - 90px);min-height:570px}}";style.textContent+="[data-ui-theme] .g-ticket-to-ride button[data-ui-role]:not(#_):not(#_){min-height:40px;padding:5px 8px;white-space:normal}\n[data-ui-theme] .g-ticket-to-ride .mapbar button[data-ui-role]:not(#_):not(#_){min-width:34px;min-height:34px;padding:3px 6px}\n[data-ui-theme] .g-ticket-to-ride .player[data-ui-role]:not(#_):not(#_){min-width:0;padding:6px 8px}\n[data-ui-theme] .g-ticket-to-ride .player.active{outline:2px solid var(--uik-accent);outline-offset:-2px}\n[data-ui-theme] .g-ticket-to-ride .ttr-avatar[data-ui-role]{position:relative;width:32px;height:32px;padding:3px;display:inline-grid;place-items:center;overflow:visible;vertical-align:middle}\n[data-ui-theme] .g-ticket-to-ride .ttr-avatar>.av{width:100%!important;height:100%!important;border-radius:50%;overflow:hidden}\n[data-ui-theme] .g-ticket-to-ride .ttr-speech[data-ui-role]:not(#_):not(#_){padding:3px 5px;overflow-wrap:anywhere}\n[data-ui-theme] .g-ticket-to-ride .desk .panel[data-ui-role]:not(#_):not(#_),[data-ui-theme] .g-ticket-to-ride .sidebar .panel[data-ui-role]:not(#_):not(#_){padding:6px;min-width:0}\n[data-ui-theme] .g-ticket-to-ride button[aria-pressed=true]{outline:2px solid var(--uik-accent);outline-offset:-3px}";root.innerHTML="<div class=\"ttr-choose\"><h2>시리즈 선택</h2><div class=\"settings\"><select id=\"edition\" aria-label=\"시리즈\"></select><button data-skin=\"button\" class=\"primary\" id=\"start\">여행 시작</button></div><p>아카이브에서 정한 인원에 맞는 판본만 선택할 수 있어.</p></div><div class=\"ttr-map-name\" hidden></div>\n<main class=\"layout\" hidden><div id=\"players\" class=\"players\"></div><div id=\"status\" class=\"status\" role=\"status\"></div><section class=\"mapwrap\" data-skin=\"panel\"><div class=\"mapbar\"><strong>철도 지도</strong><button id=\"stationButton\" hidden>기차역</button><button id=\"minus\" aria-label=\"지도 축소\">−</button><span id=\"zoomlabel\">100%</span><button id=\"plus\" aria-label=\"지도 확대\">＋</button><button id=\"fit\">전체</button></div><div class=\"board\"><svg id=\"map\" viewBox=\"0 0 870 565\" aria-label=\"철도 지도\"></svg></div><div class=\"mapfoot\"><span>드래그 이동 · 핀치/휠 확대</span><button id=\"mapfocus\">목적지 강조 없음</button></div></section><section class=\"desk\"><div class=\"panel\" data-skin=\"panel\"><div class=\"panelhead\"><b id=\"markettitle\">공개 카드 / 덱</b><span class=\"muted\">선택하여 획득</span></div><div class=\"market\" id=\"market\"></div></div><div class=\"panel\" data-skin=\"panel\"><div class=\"panelhead\"><b>내 열차 카드</b><span class=\"muted\">색상별 보유 수량</span></div><div id=\"hand\" class=\"hand\"></div></div></section><aside class=\"sidebar\"><div class=\"panel\" data-skin=\"panel\"><div class=\"tabs\"><button id=\"tabTickets\" aria-pressed=\"true\">목적지 <span id=\"ticketCount\"></span></button><button id=\"tabLog\" aria-pressed=\"false\">게임 기록</button></div><div id=\"ticketPane\"><div class=\"muted\">티켓을 누르면 지도에서 두 도시 강조</div><div id=\"tickets\"></div><button id=\"drawtickets\">목적지 뽑기</button></div><div id=\"logPane\" hidden><div class=\"desktoplogtitle\">게임 기록</div><div id=\"log\" class=\"log\"></div></div><h3 id=\"resultTitle\" hidden>최종 정산</h3><div id=\"result\" hidden></div></div></aside></main>\n<dialog id=\"actionDialog\" aria-labelledby=\"actionTitle\"><div class=\"dialogtop\"><h2 id=\"actionTitle\">노선 건설</h2><button id=\"actionClose\" aria-label=\"닫기\">닫기</button></div><div id=\"claim\"></div><div id=\"station\" hidden></div><div id=\"tunnel\" hidden></div><p id=\"actionError\" role=\"alert\" style=\"color:#ffd39b\"></p></dialog><dialog id=\"ticketDialog\" aria-labelledby=\"ticketTitle\"><h2 id=\"ticketTitle\">목적지 티켓 선택</h2><div id=\"pending\"></div><p id=\"ticketError\" role=\"alert\" style=\"color:#ffd39b\"></p></dialog>\n";root.prepend(style);container.append(root);root.querySelector('#market').parentElement.classList.add('ttr-market-panel');root.querySelector('#hand').parentElement.classList.add('ttr-hand-panel');for(const el of root.querySelectorAll('.desk .panel,.sidebar .panel,.ttr-choose'))el.dataset.uiRole='panel-standard';for(const id of ['start','stationButton','minus','plus','fit','mapfocus','tabTickets','tabLog','drawtickets','actionClose'])root.querySelector('#'+id).dataset.uiRole=id==='start'||id==='drawtickets'?'button-primary':'button-secondary';

const assetURLs=new Map(),ownedURLs=[];function artURL(id){if(assetURLs.has(id))return assetURLs.get(id);let u=ctx.art?.(id)?.[0]||'';if(typeof u!=='string'||!(/^(data:image\/(?:png|jpeg|webp);base64,|blob:)/.test(u)))u='';if(u.startsWith('data:')){try{let comma=u.indexOf(','),bytes=Uint8Array.from(atob(u.slice(comma+1)),c=>c.charCodeAt(0));u=URL.createObjectURL(new Blob([bytes],{type:u.slice(5,u.indexOf(';'))}));ownedURLs.push(u)}catch{u=''}}assetURLs.set(id,u);return u}const cssArt=id=>artURL(id)?'url("'+artURL(id)+'")':'none';const pieceColors=['red','blue','green','yellow','black'];
for(const [key,id] of [['bg','bg'],['frame','frame-train'],['ticket','frame-ticket'],['deck','back-train'],['ticketback','back-ticket']])root.style.setProperty('--ttr-'+key,cssArt(id));
if(artURL('bg'))root.classList.add('has-table-art');if(artURL('frame-ticket'))root.classList.add('has-ticket-art');if(artURL('back-train'))root.classList.add('has-deck-art');if(artURL('back-ticket'))root.classList.add('has-ticketback-art');
style.textContent+=`
.g-ticket-to-ride.has-table-art{background:var(--ttr-bg) center/cover fixed}.g-ticket-to-ride .edition-art{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:12px 0}.g-ticket-to-ride .edition-art button{position:relative;overflow:hidden;padding:0;min-height:85px;aspect-ratio:3/2;background:#263128;border:2px solid #827357}.g-ticket-to-ride .edition-art button[aria-pressed=true]{border-color:#ffd58a;box-shadow:0 0 0 2px #a77b36}.g-ticket-to-ride .edition-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}.g-ticket-to-ride .edition-art span{position:absolute;bottom:0;left:0;right:0;padding:8px 4px;color:#fff;background:#151b14c9;font-weight:800;pointer-events:none}.g-ticket-to-ride .card.has-art{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:76px;isolation:isolate;background:var(--c);color:var(--ink);padding:5px 2px}.g-ticket-to-ride .card.has-art::after{content:'';position:absolute;inset:0;background:var(--ttr-frame) center/100% 100% no-repeat;pointer-events:none;z-index:-1}.g-ticket-to-ride .card.has-art img{width:95%;height:36px;object-fit:contain;pointer-events:none}.g-ticket-to-ride .card.has-art strong{margin:0;color:#18140d;background:#f8ebc8e8;border-radius:4px;padding:1px 4px;font-size:17px}.g-ticket-to-ride .card.has-art .card-label{background:#f8ebc8e8;color:#20190f;border-radius:3px;padding:1px 2px;font-size:10px}.g-ticket-to-ride.has-deck-art #deck{background:linear-gradient(#0000,#0005),var(--ttr-deck) center/cover!important;text-shadow:0 1px 3px #000;align-self:stretch}.g-ticket-to-ride.has-ticket-art .ticket{background:#efdfb9 var(--ttr-ticket) center/100% 100% no-repeat;padding:13px 12px;color:#231e16}.g-ticket-to-ride.has-ticketback-art #drawtickets{background:linear-gradient(#142b21a6,#142b21d9),var(--ttr-ticketback) center/cover;color:#fff4d0}.g-ticket-to-ride .ttr-icon{width:23px;height:23px;object-fit:contain;vertical-align:middle;pointer-events:none}.g-ticket-to-ride .mapwrap{isolation:isolate}.g-ticket-to-ride .citylabel{font-size:10px;stroke-width:3px}.g-ticket-to-ride .card.has-art[disabled]{filter:none}.g-ticket-to-ride .hand .card.has-art:disabled{opacity:1}@media(max-width:900px){.g-ticket-to-ride .card.has-art{min-height:58px;padding:3px 1px}.g-ticket-to-ride .card.has-art img{height:25px}.g-ticket-to-ride .card.has-art .card-label{font-size:9px}.g-ticket-to-ride .card.has-art strong{font-size:14px}.g-ticket-to-ride .edition-art{gap:6px}.g-ticket-to-ride.has-ticket-art .ticket{padding:10px 8px}}`;
style.textContent+=`
.g-ticket-to-ride .desk .market,.g-ticket-to-ride .desk .hand{align-items:start;gap:5px}
.g-ticket-to-ride .card.has-art,.g-ticket-to-ride .card.has-art:hover:not(:disabled){display:block;position:relative;aspect-ratio:5/7;width:100%;height:auto;min-height:0;padding:0;overflow:hidden;border:1px solid #b88f49;border-radius:6px;isolation:isolate;background:linear-gradient(145deg,#fff5dc35,#25160935),var(--c);box-shadow:0 2px 4px #0006;container-type:inline-size}
.g-ticket-to-ride .card.has-art::after{z-index:2;inset:0;background:var(--ttr-frame) center/100% 100% no-repeat}
.g-ticket-to-ride .card.has-art img{position:absolute;z-index:1;left:2%;top:43%;width:96%;height:auto;aspect-ratio:1;max-width:none;transform:translateY(-50%);object-fit:contain;filter:drop-shadow(0 1px 1px #0007)}
.g-ticket-to-ride .card.has-art .card-label{position:absolute;z-index:3;top:7%;left:7%;right:7%;line-height:1.05;font-weight:900;font-size:clamp(8px,20cqw,15px);color:#251a0f;background:none;padding:0;text-shadow:0 1px #fff7df}
.g-ticket-to-ride .card.has-art strong{position:absolute;z-index:3;bottom:6%;left:15%;right:15%;background:none;font:900 clamp(12px,32cqw,25px)/1 var(--fk,system-ui);padding:0;color:#22190d;text-shadow:0 1px #fff8e4}
.g-ticket-to-ride .card.has-art.black-card{background:radial-gradient(ellipse at 50% 43%,#d9c8a6 0,#b0a18a 45%,#414148 92%)}.g-ticket-to-ride .hand .card.has-art.empty-hand img{opacity:.85}.g-ticket-to-ride .hand .card.has-art.empty-hand strong{color:#675c48}
.g-ticket-to-ride.has-deck-art #deck{width:100%;aspect-ratio:5/7;min-height:0;position:relative;align-self:start;padding:0;background:var(--ttr-deck) center/100% 100% no-repeat!important;border:1px solid #b88f49;border-radius:6px;display:flex;align-items:flex-end;justify-content:center;overflow:hidden;box-shadow:2px 3px 0 #ad8a50}
.g-ticket-to-ride #deck .deck-count{display:block;background:#17291de8;color:#fff3d5;border-radius:5px 5px 0 0;font-weight:800;font-size:clamp(10px,1.2vw,14px);padding:3px 5px;line-height:1.2;min-width:70%;text-shadow:none}
.g-ticket-to-ride .market:has(> #deck:only-child){grid-template-columns:1fr;justify-items:center}
.g-ticket-to-ride.has-deck-art .market:has(> #deck:only-child) #deck{width:100%;aspect-ratio:auto;min-height:70px;display:flex;align-items:center;justify-content:center;gap:12px;background:linear-gradient(110deg,#354638,#202d24)!important;box-shadow:none;padding:6px}
.g-ticket-to-ride.has-deck-art .market:has(> #deck:only-child) #deck::before{content:'';display:block;flex:0 0 46px;height:64.4px;background:var(--ttr-deck) center/100% 100% no-repeat;border-radius:4px;box-shadow:2px 2px #bba06c}
.g-ticket-to-ride .market:has(> #deck:only-child) #deck .deck-count{min-width:0;background:none;font-size:14px}
.g-ticket-to-ride.has-ticket-art .ticket{background:linear-gradient(90deg,#e2c18b,#f9efd2 9%,#f5e6c1 91%,#d7b47b);border:2px solid #a97b3e;box-shadow:inset 0 0 0 2px #fff0c8,inset 0 0 0 4px #c49d5e;position:relative;min-height:43px;padding:9px 12px;line-height:1.3;color:#292015;font-weight:700;border-radius:5px}
.g-ticket-to-ride.has-ticket-art .ticket.done{border-left:5px solid #478b42}.g-ticket-to-ride .ticket .tickstate{flex:0 0 18px;text-align:center}.g-ticket-to-ride .ticket .tickstate img{width:18px;height:18px}.g-ticket-to-ride .ticket b{color:#2d2113}
.g-ticket-to-ride .citylabel{fill:#302516;stroke:none;font-family:system-ui,sans-serif;font-weight:800;pointer-events:none;paint-order:normal}.g-ticket-to-ride .citylabel.marked{fill:#543000;stroke:none}.g-ticket-to-ride .citydot{stroke:#30251d;stroke-width:2.3}.g-ticket-to-ride .routehit.selected .segment,.g-ticket-to-ride .routehit:focus .segment{stroke:#fff5ba;stroke-width:3.5}.g-ticket-to-ride .routehit.latest .segment{stroke:#f6cd50;stroke-width:2.6}
@media(min-width:901px){.g-ticket-to-ride .desk .market,.g-ticket-to-ride .desk .hand{max-width:100%}.g-ticket-to-ride .card.has-art{max-width:94px;justify-self:center}.g-ticket-to-ride.has-deck-art #deck{max-width:94px;justify-self:center}.g-ticket-to-ride.has-deck-art .market:has(> #deck:only-child) #deck{max-width:none}}
@media(max-width:900px){.g-ticket-to-ride .desk .market,.g-ticket-to-ride .desk .hand{gap:4px}.g-ticket-to-ride .desk .hand:has(> :nth-child(9)){grid-template-columns:repeat(5,minmax(0,1fr))}.g-ticket-to-ride .desk .hand:has(> :nth-child(7):last-child){grid-template-columns:repeat(7,minmax(0,1fr))}.g-ticket-to-ride .desk .hand:has(> :nth-child(9)) .card.has-art{max-width:67px;justify-self:center}.g-ticket-to-ride .card.has-art .card-label{font-size:clamp(8px,19cqw,13px)}.g-ticket-to-ride .card.has-art strong{font-size:clamp(12px,31cqw,22px)}.g-ticket-to-ride.has-ticket-art .ticket{font-size:13px}}
`;
style.textContent+=`
.g-ticket-to-ride .card.has-art .card-label{display:none!important}
.g-ticket-to-ride .card.has-art img{top:44%;width:98%;left:1%}
.g-ticket-to-ride .card.has-art strong,.g-ticket-to-ride .hand .card strong{font-family:system-ui,sans-serif;font-weight:900;font-size:clamp(13px,35cqw,29px);line-height:1.05;bottom:7%;text-shadow:0 1px 1px #fffae8}
.g-ticket-to-ride .hand .card.has-art.empty-hand strong{color:#74664e;font-weight:700}
.g-ticket-to-ride .hand .card.has-art.empty-hand img{opacity:.65}
.g-ticket-to-ride .citydot{stroke-width:1.6}
.g-ticket-to-ride .routehit.selected .segment,.g-ticket-to-ride .routehit:focus .segment{stroke:#fff4a6;stroke-width:2.1;filter:none}
.g-ticket-to-ride .routehit.latest .segment{stroke:#f9d55d;stroke-width:1.7}
.g-ticket-to-ride .routehit.eligible:hover .segment{stroke:#fff4c6;stroke-width:1.8}
.g-ticket-to-ride .ticket{font-family:system-ui,sans-serif}
.g-ticket-to-ride .mapbar strong,.g-ticket-to-ride .panelhead,.g-ticket-to-ride .status{font-family:system-ui,sans-serif}
.g-ticket-to-ride .has-deck-art .market #deck::before{aspect-ratio:5/7}
@media(max-width:900px){.g-ticket-to-ride .mapbar button{min-width:30px}.g-ticket-to-ride .desk .hand{gap:3px}}
`;
const icon=(id,fallback='')=>artURL('symbol-'+id)?'<img class="ttr-icon" alt="" src="'+artURL('symbol-'+id)+'">':fallback;
const net=ctx.net||null,host=net?.role==='host',guest=net?.role==='guest',offs=[];let waiting=false,lost=!!(guest&&net.lost),lastRev=-1;const remote=p=>!!(host&&net.isRemote(p));const meSeat=guest?net.seat:ctx.players.findIndex(p=>p.human);if(meSeat<0)throw Error('인간 좌석 없음');
const nameOf=i=>i===meSeat?'나':String(ctx.players[i]?.name||'AI '+i);
const escapeHTML=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let destroyed=false,finished=false,seq=0;const speech=new Map(),speechTimers=new Map(),speechLog=[];let detachMaterial=null;const fx=ctx.fx?.scope?.(root);function fxPlay(key,opt={}){try{Promise.resolve(fx?.play?.(key,opt)).catch(()=>{})}catch{}}
function say(p,key,fallback){if(ctx.players[p]?.human||ctx.players[p]?.remote)return;let t=ctx.dialogue?ctx.dialogue.say(p,key,{eventId:++seq,fallback}):ctx.say?.(p,fallback);if(!t)return;displaySpeech(p,t);if(host)net.note('say',{seat:p,t:String(t)});}
function displaySpeech(p,t){speech.set(p,String(t));speechLog.unshift(nameOf(p)+": "+String(t));if(speechLog.length>25)speechLog.pop();clearTimeout(speechTimers.get(p));speechTimers.set(p,setTimeout(()=>{speech.delete(p);root.querySelector('[data-ttr-speech="'+p+'"]')?.remove()},ctx.readMs?.(t)??3500))}
let pendingFx=null;
function ttrFxSnapshot(){return {owners:{...s.owners},stations:{...s.stations},phase:s.phase,score:s.players.map(p=>p.score),counts:s.players.map(p=>p.handCount??p.hand.length),hand:s.players[meSeat].hand.slice(),tickets:s.players[meSeat].tickets.slice(),completed:(s.players[meSeat].completed||[]).slice()};}
function presentTtr(before,a,p){if(!before||!s||!mapWidget)return;const svg=mapWidget.root.querySelector('.bm-main'),cam=mapWidget.getCamera(),rect=svg?.getBoundingClientRect(),matrix=svg?.getScreenCTM();if(!rect||!matrix)return;const point=(x,y)=>{const t=new DOMPoint(cam.viewportWidth/2+(x-cam.x)*cam.scale,cam.viewportHeight/2+(y-cam.y)*cam.scale).matrixTransform(matrix),w=28,h=28;return t.x>=rect.left&&t.x<=rect.right&&t.y>=rect.top&&t.y<=rect.bottom?{x:t.x-w/2,y:t.y-h/2,w,h,cx:t.x,cy:t.y}:null;};let sound=true;for(const id of Object.keys(s.owners).filter(id=>before.owners[id]!==s.owners[id])){const item=mapItems.find(d=>d.routeId===id);if(!item||mapFilter==='mine'&&!item.mine||mapFilter==='available'&&!item.eligible)continue;const pts=item.slots?.length?item.slots:item.points;const stride=Math.max(1,Math.ceil(pts.length/6));for(let i=0;i<pts.length;i+=stride){const x=pts[i],next=pts[Math.min(pts.length-1,i+1)],anchor=point(x.x,x.y);if(anchor){fxPlay('cardAction',{el:anchor,kind:'trainCouple',direction:Number.isFinite(x.ang)?x.ang:Math.atan2(next.y-x.y,next.x-x.x),sound,color:pc[s.owners[id]]});sound=false;}}}
for(const id of Object.keys(s.stations).filter(id=>before.stations[id]!==s.stations[id])){const d=mapItems.find(d=>d.cityId===id),el=d&&point(d.x,d.y);if(el)fxPlay('cardAction',{el,kind:'buildRise',color:pc[s.stations[id]]});}
const me=s.players[meSeat],map=m();for(const id of me.tickets){const t=map.tickets.find(t=>t.id===id);if(t&&before.tickets.includes(id)&&!TTRCore.connected(map,before.owners,meSeat,t.a,t.b)&&TTRCore.connected(map,s.owners,meSeat,t.a,t.b)){const el=[...$('tickets').querySelectorAll('[data-ticket]')].find(n=>n.dataset.ticket===id);if(el&&el.getBoundingClientRect().width)fxPlay('cardAction',{el,kind:'seal'});}}
if((me.completed||[]).some(id=>!before.completed.includes(id)))fxPlay('cardAction',{el:root.querySelector('#ticketCount'),kind:'seal'});
s.players.forEach((v,i)=>{const n=v.score-before.score[i],el=$('players').children[i]?.querySelector('[data-ba-major]');if(n&&el)ctx.numberMotion?.popup?.(el,n,{art:true});});
if((a?.type==='draw'&&p===meSeat)||(!a&&me.hand.length>before.hand.length)){const color=me.hand.find(c=>me.hand.filter(x=>x===c).length>before.hand.filter(x=>x===c).length);const el=color&&root.querySelector('[data-ttr-color="'+color+'"]');if(el)fxPlay('cardAction',{el,kind:'reward',power:.65});}
if(s.phase==='tunnel'&&before.phase!=='tunnel'&&s.turn===meSeat)fxPlay('cardAction',{el:root.querySelector('#actionDialog [data-ui-role="button-primary"]')||root.querySelector('#status'),kind:'alarmSweep',power:.8});
if(a?.type==='tunnel-cancel')fxPlay('cardAction',{el:$('status'),kind:'trickLoss',power:.7});
}
function perform(a,p){let before={...s.owners},phase=s.phase;pendingFx={before:ttrFxSnapshot(),a,p};TTRCore.apply(s,a,p);let built=Object.keys(s.owners).filter(k=>before[k]!==s.owners[k]);if(built.length){say(p,'claim','good')}else if(a.type==='tunnel-cancel'){say(p,'tunnel.cancel','bad')}else if(a.type==='station'){say(p,'station','good')}if(s.phase==='ended'){for(let i=0;i<ctx.players.length;i++)say(i,s.result.winners.includes(i)?'win':'lose',s.result.winners.includes(i)?'win':'lose')}else if(s.turn!==p){fxPlay('turnStart',{mine:s.turn===meSeat})}}
let standingTurn=null;function afterRender(){const turn=s.phase==='ended'?null:s.turn;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}if(!net&&s.phase!=='ended')ctx.autosave?.(JSON.parse(JSON.stringify(s)));if(net){const label=guest?(lost?'연결 종료':waiting?'전송 중':'멀티플레이 참가'):(remote(s.turn)?'손님 행동 대기':net.remoteSeats?.some(i=>net.isLost(i))?'연결 종료 자리 AI 인계':'멀티플레이 방장');$('status').append(document.createTextNode(' · '+label));}const els=[...$('players').children];els.forEach((el,i)=>{el.dataset.uiRole='panel-player';let avatar=ctx.avatar?.(i,ctx.ui?.theme?'css':28);if(avatar instanceof Node){let wrap=document.createElement('span');wrap.className='ttr-avatar';wrap.dataset.uiRole=s.turn===i&&s.phase!=='ended'?'avatar-active':'avatar-inactive';wrap.append(avatar);el.prepend(wrap)}if(speech.has(i)){let line=document.createElement('span');line.className='ttr-speech';line.dataset.uiRole='bubble-speech';line.dataset.ttrSpeech=i;line.textContent=speech.get(i);el.append(line)}});for(let line of [...speechLog].reverse()){let el=document.createElement('div');el.textContent=line;el.className='ttr-speech';$('log').prepend(el)}try{detachMaterial?.();detachMaterial=fx?.material?.([...root.querySelectorAll('.card')],{kind:'glare'})}catch{}}


let s,gameDifficulty="auto",selected=null,selectedCity=null,zoom=1,timer=null,panX=0,panY=0,focusTicket=null,lastRoutes=[],previousOwners={},gestureUntil=0,pendingAutoOpen=true;const $=id=>root.querySelector('[id="'+id+'"]'),pc=['#dc4545','#366bd1','#319a64','#dba628','#35343c'],colors={red:'#e23c38',green:'#229b4b',yellow:'#f5d129',blue:'#2378db',orange:'#ef8c23',purple:'#a34bc5',white:'#fff9ea',black:'#303038',gray:'#a4a4a4',wild:'linear-gradient(135deg,#e56d5d,#e4c154,#6ab77e,#6e8ed3)'},labels={red:'빨강',green:'초록',yellow:'노랑',blue:'파랑',orange:'주황',purple:'보라',white:'흰색',black:'검정',gray:'회색',wild:'기관차'};const m=()=>TTRCore.map(s),ko=id=>ttrCityKo(m(),id),ticketKo=t=>ko(t.a)+' – '+ko(t.b),localLog=msg=>{let value=String(msg);for(let c of Object.values(m().cities).sort((a,b)=>b.name.length-a.name.length))value=value.split(c.name).join(ko(c.id));for(let color of [...TTR_COLORS,'wild','gray'])value=value.replaceAll('공개 '+color+' 카드','공개 '+labels[color]+' 카드');return value},human=()=>!!s&&!destroyed&&!finished&&!waiting&&!lost&&s.turn===meSeat&&s.phase!=='ended',moves=()=>guest?(s?.moves||[]):TTRCore.legal(s);function act(a){try{$('actionError').textContent='';$('ticketError').textContent='';if(!human())return;if(guest){waiting=true;closeAction();render();afterRender();if(!net.move(a)){waiting=false;render();afterRender();$('status').textContent='전송 실패 · 다시 선택';}return;}if(!remoteMoveOK(s,meSeat,a))throw Error('합법 행동이 아닙니다');perform(a,meSeat);selected=null;selectedCity=null;closeAction();update();}catch(e){let el=$('actionDialog').open?$('actionError'):$('ticketDialog').open?$('ticketError'):$('status');el.textContent=e.message}}
function update(){render();afterRender();const event=pendingFx;pendingFx=null;if(event)presentTtr(event.before,event.a,event.p);if(host)net.publish(s);schedule()}
function finishNet(r){if(finished||destroyed||!r)return;finished=true;ctx.standingAvatars?.finish(r);clearTimeout(timer);if(!net)ctx.clearAutosave?.();fxPlay(r.ranking.some(x=>x.seat===meSeat&&x.rank===1)?'win':'lose');if(host)net.end(r);timer=setTimeout(()=>{if(!destroyed)ctx.finish(r)},ctx.delay?.(550)??550)}
function schedule(){clearTimeout(timer);if(destroyed||finished||!s||guest)return;if(s.phase==='ended'){finishNet(result(s));return;}if(s.turn!==meSeat&&!remote(s.turn)){const seat=s.turn;timer=setTimeout(()=>{if(destroyed||finished||s.turn!==seat||remote(seat))return;let p=ctx.players[seat],choice=game.botChoose(s,p.traits||{},ctx.rng,{seat,rivalSeats:p.rivalSeats||[]});perform(choice.move,seat);update()},ctx.delay?.(260)??260)}}
function start(){if(s||destroyed||guest)return;pendingAutoOpen=true;s=newGame({players:ctx.players,options:{mapId:$('edition').value},rng:ctx.rng});enter()}
function enter(){root.querySelector('.ttr-choose').hidden=true;root.querySelector('.layout').hidden=false;let banner=root.querySelector('.ttr-map-name');banner.hidden=false;banner.textContent=m().name;mapToolsTitle.textContent=m().name.replace(' (지도 검수판)','');syncTicketPresentation();update()}
function card(c,txt,attrs=''){const u=artURL('traincard-'+c),count=(txt||'').match(/<strong>(.*?)<\/strong>/)?.[1],n=count==null?null:Number(count);return `<button class="card ${u?'has-art':''} ${n===0?'empty-hand':''} ${c==='black'?'black-card':''}" style="--c:${colors[c]};--ink:${c==='black'?'white':'#151915'}" title="${labels[c]}" ${attrs}${count==null?` aria-label="${labels[c]} 카드"`:'' }>${u?`<img src="${u}" alt="">`:''}<span class="card-label">${labels[c]}</span>${count==null?'':`<strong>${count}</strong>`}</button>`}
function bounds(){const map=m(),w=map.width||870,h=map.height||565,el=root.querySelector('.board');const ratio=el.clientHeight>0?Math.max(w/h,Math.min(2.45,Math.round(el.clientWidth/el.clientHeight*20)/20)):2.25;return [ttrLandscape.matches&&map.id!=='nordic-2007'?Math.max(w,Math.round(h*ratio)):w,h]}
function updateView(){let [w,h]=bounds(),vw=w/zoom,vh=h/zoom;panX=Math.max(0,Math.min(w-vw,panX));panY=Math.max(0,Math.min(h-vh,panY));$('map').setAttribute('viewBox',`${panX} ${panY} ${vw} ${vh}`);$('zoomlabel').textContent=Math.round(zoom*100)+'%'}
function scaleTo(z,x=.5,y=.5){let [w,h]=bounds(),nx=Math.max(1,Math.min(4,z));panX+=w*x*(1/zoom-1/nx);panY+=h*y*(1/zoom-1/nx);zoom=nx;updateView()}
function showAction(kind){$('actionError').textContent='';$('actionTitle').innerHTML=kind==='station'?icon('station')+' 기차역 건설':kind==='tunnel'?icon('tunnel')+' 터널 추가 지불':(selected&&m().routes.find(r=>r.id===selected)?.ferry?icon('ferry')+' ':'')+'노선 건설';for(let id of ['claim','station','tunnel'])$(id).hidden=id!==kind;$('actionClose').hidden=kind==='tunnel';if(!$('actionDialog').open)$('actionDialog').showModal()}
function closeAction(){if($('actionDialog').open)$('actionDialog').close()}
const layoutCache=new Map();
style.textContent+="\n.g-ticket-to-ride .bm-root,.g-ticket-to-ride .bm-stage{position:relative;display:flex;flex:1;min-height:0;min-width:0;width:100%;height:100%;overflow:hidden;touch-action:none;overscroll-behavior:contain}\n.g-ticket-to-ride .board .bm-main{display:block;width:100%!important;height:100%!important;touch-action:none;user-select:none;outline-offset:-3px}\n.g-ticket-to-ride .board .bm-mini{position:absolute;top:8px;right:8px;width:108px!important;height:76px!important;min-height:0!important;background:#e4dcc0;border:1px solid #74694b;border-radius:6px;touch-action:none;cursor:pointer}\n.g-ticket-to-ride .bm-choices{position:absolute;bottom:8px;left:8px;right:8px;display:grid;gap:5px;max-height:55%;overflow:auto;touch-action:pan-y;overscroll-behavior:contain;background:#24362a;padding:8px;border:1px solid #9b967a;border-radius:8px;color:#f2e8d0;z-index:3}\n.g-ticket-to-ride .bm-choices[hidden]{display:none!important}\n.g-ticket-to-ride .bm-choice{display:flex;align-items:center;gap:6px;text-align:left;min-height:44px}\n.g-ticket-to-ride .bm-choice small{margin-left:auto}\n.g-ticket-to-ride .bm-swatch{width:12px;height:12px;border:1px solid #eee;border-radius:3px;flex-shrink:0}\n.g-ticket-to-ride .mapbar{flex-wrap:wrap}.g-ticket-to-ride .mapbar select{font-size:12px;max-width:120px;padding:5px 8px;min-height:36px}.g-ticket-to-ride .board{align-items:stretch;justify-content:stretch}.g-ticket-to-ride .mapfoot{flex-wrap:wrap}.g-ticket-to-ride #bm-direct{max-width:100%;min-width:0;font-size:11px;padding:3px 6px}\n@media(max-width:900px){.g-ticket-to-ride .board{height:clamp(300px,50dvh,530px)!important;flex:none;min-height:0}.g-ticket-to-ride .mapbar strong{display:none}.g-ticket-to-ride .mapbar{justify-content:flex-end;gap:5px}.g-ticket-to-ride .mapbar select{margin-right:auto;max-width:98px;min-height:40px}.g-ticket-to-ride .mapbar button{min-height:40px;min-width:34px}.g-ticket-to-ride #actionDialog{position:fixed;inset:auto 0 0;margin:0 auto;width:min(100%,560px);max-width:100%;max-height:50dvh;border-radius:14px 14px 0 0;padding-bottom:max(12px,env(safe-area-inset-bottom));overflow:auto}.g-ticket-to-ride #actionDialog button{min-height:44px}.g-ticket-to-ride #actionDialog::backdrop{background:#0004}.g-ticket-to-ride .mapfoot span{white-space:normal}}\n";
style.textContent+=MOBILE_PORTRAIT_CSS;
style.textContent+=`
/* T2 landscape cards and map-first table. Portrait remains a fallback. */
.g-ticket-to-ride.g-ticket-to-ride .card,.g-ticket-to-ride.g-ticket-to-ride .card.has-art,.g-ticket-to-ride.g-ticket-to-ride .card.has-art:hover:not(:disabled){position:relative;display:flex;align-items:center;justify-content:center;aspect-ratio:7/5;width:100%;height:auto;min-height:0;max-width:none;min-width:0;padding:2px;overflow:hidden;border-radius:5px;border:1px solid #c7a66e;background:linear-gradient(150deg,#fff7df55,#16120d44),var(--c);isolation:isolate;container-type:inline-size;box-shadow:inset 0 0 0 2px #f8e6b94a,0 2px 4px #0005}
.g-ticket-to-ride.g-ticket-to-ride .card.has-art::after{background:var(--ttr-frame) center/100% 100% no-repeat;z-index:2}
.g-ticket-to-ride.g-ticket-to-ride .card.has-art img{position:absolute;inset:14% 5% 9%;width:90%;height:77%;aspect-ratio:auto;transform:none;object-fit:contain;pointer-events:none;z-index:1}
.g-ticket-to-ride.g-ticket-to-ride .card .card-label,.g-ticket-to-ride.g-ticket-to-ride .card.has-art .card-label{display:block!important;position:absolute;z-index:3;inset:4% auto auto 4%;max-width:90%;padding:1px 3px;border-radius:3px;background:#f9efdce8;color:#261e15;font:700 clamp(9px,15cqw,13px)/1.1 system-ui;text-shadow:none;white-space:nowrap}
.g-ticket-to-ride.g-ticket-to-ride .card strong,.g-ticket-to-ride.g-ticket-to-ride .card.has-art strong{position:absolute;inset:auto 4% 5% auto;z-index:4;background:#fff2d9;color:#251b11;border:1px solid #a48758;border-radius:4px;padding:1px 4px;margin:0;font:900 clamp(12px,27cqw,23px)/1.1 system-ui;text-shadow:none}
.g-ticket-to-ride.g-ticket-to-ride .card.empty-hand{filter:saturate(.4);opacity:.72}
.g-ticket-to-ride.g-ticket-to-ride #deck,.g-ticket-to-ride.g-ticket-to-ride.has-deck-art #deck{aspect-ratio:7/5;width:100%;height:auto;min-height:0;max-width:none;align-self:center;display:flex;justify-content:center;align-items:flex-end;overflow:hidden;border:1px solid #c7a66e;background:var(--ttr-deck) center/100% 100% no-repeat,repeating-linear-gradient(45deg,#5b4533 0 7px,#73583e 7px 14px)!important}
.g-ticket-to-ride.g-ticket-to-ride.has-deck-art .market:has(> #deck:only-child) #deck::before{display:none}
.g-ticket-to-ride.g-ticket-to-ride .ticket{min-height:34px;padding:5px 7px}
.g-ticket-to-ride.g-ticket-to-ride.has-ticket-art .ticket{background:var(--ttr-ticket) center/100% 100% no-repeat,linear-gradient(90deg,#e2c18b,#f9efd2 9%,#f5e6c1 91%,#d7b47b)}
.g-ticket-to-ride.g-ticket-to-ride.has-ticketback-art #drawtickets{background:linear-gradient(#1d2b20a6,#1d2b20d9),var(--ttr-ticketback) center/contain no-repeat,#725638}
.g-ticket-to-ride .ttr-rotate-hint{display:none}
@media(max-width:700px) and (orientation:portrait){.g-ticket-to-ride .ttr-rotate-hint{display:block;font-size:11px;color:#f5d594}}
@media(orientation:landscape) and (min-width:600px){
 .g-ticket-to-ride.g-ticket-to-ride{--wood:#473323;--wood-panel:#62472f;--dock:#304958;background:radial-gradient(ellipse at 40% 0,#775639,#3b2b21 85%);height:calc(100dvh - env(safe-area-inset-top) - env(safe-area-inset-bottom));min-height:0!important;overflow:hidden;padding:0 max(3px,env(safe-area-inset-right)) 0 max(3px,env(safe-area-inset-left))}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-map-name:not([hidden]){height:24px;min-height:0;padding:2px 48px 2px 6px;text-align:left;font-size:12px;background:var(--wood)}
 .g-ticket-to-ride.g-ticket-to-ride .layout:not([hidden]){height:calc(100% - 24px);min-height:0;max-width:none;margin:0;padding:3px;display:grid;grid-template-columns:minmax(110px,.85fr) minmax(0,2.5fr) minmax(85px,.5fr);grid-template-rows:minmax(38px,auto) minmax(18px,auto) minmax(0,1fr) clamp(64px,20dvh,106px);gap:4px}
 .g-ticket-to-ride.g-ticket-to-ride .players{grid-column:1/-1;grid-row:1;gap:4px;overflow:visible}
 .g-ticket-to-ride.g-ticket-to-ride .player{position:relative;min-width:0!important;font-size:clamp(10px,1.5vw,14px);line-height:1.2;padding:3px 5px;border-left-width:4px;background:linear-gradient(110deg,color-mix(in srgb,var(--p) 62%,#3d2b20),#352b24)}
 .g-ticket-to-ride.g-ticket-to-ride .player .ttr-avatar{width:26px;height:26px;max-width:26px;margin-right:3px;float:left}
 .g-ticket-to-ride.g-ticket-to-ride .player .ttr-speech[data-ttr-speech]{position:absolute;top:100%;left:0;width:clamp(100px,22vw,180px);max-height:4em;z-index:30;background:#efe0bd;color:#28261d;padding:4px;border-radius:5px;overflow:hidden;pointer-events:none}
 .g-ticket-to-ride.g-ticket-to-ride .player:last-child .ttr-speech{left:auto;right:0}
 .g-ticket-to-ride.g-ticket-to-ride .status{grid-column:1/-1;grid-row:2;min-height:0;padding:1px 6px;font-size:11px;background:#392b22}
 .g-ticket-to-ride.g-ticket-to-ride .mapwrap{grid-column:1/3;grid-row:3;min-height:0;min-width:0;display:flex;flex-direction:column;border-radius:4px}
 .g-ticket-to-ride.g-ticket-to-ride .board{flex:1 1 0;min-height:0;height:auto!important}
 .g-ticket-to-ride.g-ticket-to-ride .mapbar,.g-ticket-to-ride.g-ticket-to-ride .mapfoot{flex:0 0 auto;flex-wrap:nowrap;gap:3px;padding:2px 4px;background:var(--wood-panel);min-width:0}
 .g-ticket-to-ride.g-ticket-to-ride .mapbar button,.g-ticket-to-ride.g-ticket-to-ride .mapbar select,.g-ticket-to-ride.g-ticket-to-ride .mapfoot button,.g-ticket-to-ride.g-ticket-to-ride .mapfoot select{min-height:28px!important;padding:2px 5px!important;font-size:10px}
 .g-ticket-to-ride.g-ticket-to-ride .mapbar strong,.g-ticket-to-ride.g-ticket-to-ride .mapfoot>span{display:none}
 .g-ticket-to-ride.g-ticket-to-ride .mapfoot #bm-direct{flex:1;max-width:55%}
 .g-ticket-to-ride.g-ticket-to-ride .board .bm-mini{width:72px!important;height:50px!important;top:4px;right:4px}
 .g-ticket-to-ride.g-ticket-to-ride .desk{display:contents}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-market-panel{grid-column:3;grid-row:3/5;min-height:0;display:flex;flex-direction:column;align-items:stretch;gap:3px;background:var(--wood-panel);padding:3px;overflow:hidden}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-market-panel .panelhead{font-size:10px;margin:0;text-align:center;justify-content:center;flex:0 0 auto}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-market-panel .panelhead .muted{display:none}
 .g-ticket-to-ride.g-ticket-to-ride .market{display:grid;grid-template-columns:1fr;grid-template-rows:repeat(6,minmax(30px,1fr));gap:3px;flex:1;min-height:0;align-items:center;justify-items:center;overflow:auto}
 .g-ticket-to-ride.g-ticket-to-ride .market:has(> #deck:only-child){grid-template-rows:1fr}
 .g-ticket-to-ride.g-ticket-to-ride .market .card,.g-ticket-to-ride.g-ticket-to-ride .market #deck{height:100%;width:auto;max-width:100%;max-height:100%;aspect-ratio:7/5;justify-self:center;align-self:center}
 .g-ticket-to-ride.g-ticket-to-ride .market #deck .deck-count{font-size:10px;padding:2px 4px;min-width:0}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-market-panel #drawtickets{flex:0 0 auto;margin:0;min-height:32px;padding:3px;font-size:11px;line-height:1.2}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-hand-panel{grid-column:2;grid-row:4;min-height:0;display:flex;flex-direction:column;justify-content:center;padding:3px;background:var(--dock);overflow:hidden}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-hand-panel .panelhead{margin:0 0 2px;font-size:10px}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-hand-panel .panelhead .muted{display:none}
 .g-ticket-to-ride.g-ticket-to-ride .desk .hand,.g-ticket-to-ride.g-ticket-to-ride .desk .hand:has(> :nth-child(9)),.g-ticket-to-ride.g-ticket-to-ride .desk .hand:has(> :nth-child(7):last-child){display:grid;grid-auto-flow:column;grid-auto-columns:minmax(42px,1fr);grid-template-columns:none;grid-template-rows:1fr;gap:3px;align-items:center;overflow-x:auto;min-height:0;flex:1}
 .g-ticket-to-ride.g-ticket-to-ride .desk .hand .card{max-width:none;width:100%;max-height:100%;justify-self:center}
 .g-ticket-to-ride.g-ticket-to-ride .sidebar{grid-column:1;grid-row:4;min-width:0;min-height:0;display:flex;gap:0;overflow:hidden}
 .g-ticket-to-ride.g-ticket-to-ride .sidebar .panel{display:flex;flex-direction:column;min-height:0;flex:1;overflow:hidden;padding:3px;background:var(--dock)}
 .g-ticket-to-ride.g-ticket-to-ride .tabs{flex:0 0 auto;gap:2px;margin:0 0 2px}
 .g-ticket-to-ride.g-ticket-to-ride .tabs button,.g-ticket-to-ride.g-ticket-to-ride .tabs #tabLog{display:block;min-height:23px!important;padding:2px;font-size:10px;pointer-events:auto;cursor:pointer}
 .g-ticket-to-ride.g-ticket-to-ride #ticketPane:not([hidden]),.g-ticket-to-ride.g-ticket-to-ride #logPane:not([hidden]){display:block;flex:1;min-height:0;overflow:auto}
 .g-ticket-to-ride.g-ticket-to-ride #ticketPane[hidden],.g-ticket-to-ride.g-ticket-to-ride #logPane[hidden]{display:none!important}
 .g-ticket-to-ride.g-ticket-to-ride #ticketPane>.muted,.g-ticket-to-ride.g-ticket-to-ride .desktoplogtitle{display:none}
 .g-ticket-to-ride.g-ticket-to-ride #tickets,.g-ticket-to-ride.g-ticket-to-ride #log{max-height:none;overflow:visible}
 .g-ticket-to-ride.g-ticket-to-ride .ticket{margin:1px 0;padding:2px 3px;min-height:25px;font-size:10px;gap:3px;line-height:1.1}
 .g-ticket-to-ride.g-ticket-to-ride .ticket b{font-size:12px;min-width:16px}
 .g-ticket-to-ride.g-ticket-to-ride .ticket .tickstate{flex:0 0 12px;font-size:12px}
 .g-ticket-to-ride.g-ticket-to-ride .ticket .tickstate img{width:12px;height:12px}
 .g-ticket-to-ride.g-ticket-to-ride #result{overflow:auto;min-height:0}
 .g-ticket-to-ride.g-ticket-to-ride #actionDialog{inset:0 0 0 auto;margin:auto 8px auto auto;width:min(42vw,420px);max-height:88dvh;border-radius:8px}
}
@media(orientation:landscape) and (min-width:600px) and (min-height:600px){
 .g-ticket-to-ride.g-ticket-to-ride .layout:not([hidden]){grid-template-columns:minmax(170px,.75fr) minmax(0,2.7fr) minmax(125px,.52fr);grid-template-rows:minmax(50px,auto) minmax(24px,auto) minmax(0,1fr) clamp(90px,17dvh,150px)}
 .g-ticket-to-ride.g-ticket-to-ride .market .card,.g-ticket-to-ride.g-ticket-to-ride .market #deck{max-width:145px}
 .g-ticket-to-ride.g-ticket-to-ride .desk .hand .card{max-width:125px}
 .g-ticket-to-ride.g-ticket-to-ride .ticket{font-size:12px;min-height:32px}
}
`;
/* Map-first revision: local override of shared presentation sizing, not shared game rules. */
style.textContent+=`
.g-ticket-to-ride .bm-main rect[fill="#f7efda"]{opacity:.08}
.g-ticket-to-ride .bm-main path[stroke="#443c30"]{stroke-width:.65}
.g-ticket-to-ride .bm-main circle[r="5.5"]{r:3.3px}
.g-ticket-to-ride .bm-main circle[r="6.7"]{r:5px}
.g-ticket-to-ride .bm-main > g:last-child rect[fill="#fff4db"]{fill-opacity:0;stroke:none}
.g-ticket-to-ride .bm-main > g:last-child text{paint-order:stroke;stroke:#fff4db;stroke-width:1.8;stroke-linejoin:round;font-family:system-ui,sans-serif}
.g-ticket-to-ride .bm-main path[stroke="#ffdc67"]{stroke-width:6}

.g-ticket-to-ride.g-ticket-to-ride .card.has-art img{inset:2% -4%;width:108%;height:96%;object-fit:cover;object-position:center;filter:none}
.g-ticket-to-ride.g-ticket-to-ride .card.has-art .card-label{display:none!important}
.g-ticket-to-ride.g-ticket-to-ride .card:not(.has-art) .card-label{inset:25% 3% auto;max-width:none;font-size:clamp(10px,17cqw,15px);text-align:center}
.g-ticket-to-ride.g-ticket-to-ride .card strong{font-size:clamp(11px,25cqw,20px);padding:1px 3px}
@media(orientation:landscape) and (min-width:600px){
 .g-ticket-to-ride.g-ticket-to-ride{position:relative;font:12px/1.2 system-ui,sans-serif!important;background:#493525!important;padding:0 max(2px,env(safe-area-inset-right)) 0 max(2px,env(safe-area-inset-left))}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-map-name:not([hidden]){position:absolute;left:7px;top:2px;z-index:5;width:94px;height:36px;padding:3px 4px;display:flex;align-items:center;justify-content:center;font:700 10px/1.1 system-ui;background:#65482f;border:1px solid #af8950;border-radius:4px;text-align:center}
 .g-ticket-to-ride.g-ticket-to-ride .layout:not([hidden]){height:100%;padding:2px;gap:3px;grid-template-columns:minmax(108px,.88fr) minmax(0,2.65fr) minmax(86px,.56fr);grid-template-rows:40px minmax(0,1fr) clamp(51px,14dvh,92px);font-family:system-ui,sans-serif!important}
 .g-ticket-to-ride.g-ticket-to-ride .players{grid-column:1/3;grid-row:1;padding-left:100px;gap:3px;align-items:stretch;overflow:visible}
 .g-ticket-to-ride.g-ticket-to-ride .player[data-ui-role]{display:block;flex:0 1 160px;min-width:0!important;max-width:160px;padding:3px 4px!important;border:1px solid #ad8954!important;border-left:3px solid var(--p)!important;border-image:none!important;border-radius:4px!important;background:linear-gradient(110deg,color-mix(in srgb,var(--p) 65%,#5b3827),#4b3529)!important;box-shadow:none!important;font:11px/1.1 system-ui!important;white-space:nowrap;overflow:hidden}
 .g-ticket-to-ride.g-ticket-to-ride .player.active{outline:1px solid #ffe4a0;outline-offset:-2px;box-shadow:0 0 5px #f0ce72!important}
 .g-ticket-to-ride.g-ticket-to-ride .player b{font-size:11px!important}
 .g-ticket-to-ride.g-ticket-to-ride .player .ttr-avatar[data-ui-role]{display:inline-flex!important;width:24px!important;height:24px!important;max-width:24px!important;border:0!important;border-image:none!important;float:left;margin:2px 4px 0 0}
 .g-ticket-to-ride.g-ticket-to-ride .player:has(.ttr-speech){overflow:visible}
 .g-ticket-to-ride.g-ticket-to-ride .status{grid-column:3;grid-row:1;align-self:stretch;min-width:0;padding:2px 29px 2px 3px;display:flex;align-items:center;flex-wrap:wrap;gap:2px;font:700 10px/1.1 system-ui;color:#fff1c8;background:#63482f;border:0;letter-spacing:0;overflow:auto}
 .g-ticket-to-ride.g-ticket-to-ride .mapwrap{grid-column:1/3;grid-row:2;position:relative;min-height:0;border:1px solid #b59563;box-shadow:none;isolation:isolate;background:#d8d1b4}
 .g-ticket-to-ride.g-ticket-to-ride .board{position:absolute;inset:0;width:100%;height:100%!important;min-height:0;background:#d8d1b4}
 .g-ticket-to-ride.g-ticket-to-ride .mapbar,.g-ticket-to-ride.g-ticket-to-ride .mapfoot{position:absolute;z-index:4;width:auto;max-width:100%;background:#493525d9!important;border:1px solid #ad8954!important;border-radius:4px;padding:1px;gap:2px;flex-wrap:nowrap;box-shadow:none}
 .g-ticket-to-ride.g-ticket-to-ride .mapbar{top:3px;left:3px}
 .g-ticket-to-ride.g-ticket-to-ride .mapfoot{bottom:3px;right:3px}
 .g-ticket-to-ride.g-ticket-to-ride .mapbar button,.g-ticket-to-ride.g-ticket-to-ride .mapbar select,.g-ticket-to-ride.g-ticket-to-ride .mapfoot button,.g-ticket-to-ride.g-ticket-to-ride .mapfoot select,.g-ticket-to-ride.g-ticket-to-ride .tabs button,.g-ticket-to-ride.g-ticket-to-ride #drawtickets{min-height:25px!important;min-width:0!important;padding:2px 5px!important;border:1px solid #ac8b58!important;border-image:none!important;background:#6b5036!important;box-shadow:none!important;color:#fff0d2!important;font:700 10px/1.1 system-ui!important;white-space:nowrap;overflow-wrap:normal}
 .g-ticket-to-ride.g-ticket-to-ride .mapbar #zoomlabel{font-size:10px;min-width:28px}
 .g-ticket-to-ride.g-ticket-to-ride .mapbar #bm-filter{max-width:86px;margin:0}
 .g-ticket-to-ride.g-ticket-to-ride .mapfoot #bm-direct{width:105px;max-width:105px;flex:none}
 .g-ticket-to-ride.g-ticket-to-ride #mapfocus{max-width:95px}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-market-panel{grid-row:2/4;grid-column:3}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-hand-panel{grid-row:3;grid-column:2}
 .g-ticket-to-ride.g-ticket-to-ride .sidebar{grid-row:3;grid-column:1}
 .g-ticket-to-ride.g-ticket-to-ride :is(.ttr-market-panel,.ttr-hand-panel,.sidebar .panel)[data-ui-role]{border:1px solid #a4885d!important;border-image:none!important;border-radius:4px!important;padding:2px!important;box-shadow:none!important;background:#304958!important}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-market-panel[data-ui-role]{background:#62472f!important}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-market-panel .panelhead,.g-ticket-to-ride.g-ticket-to-ride .ttr-hand-panel .panelhead{display:none}
 .g-ticket-to-ride.g-ticket-to-ride .market{gap:2px;grid-template-rows:repeat(6,minmax(30px,1fr))}
 .g-ticket-to-ride.g-ticket-to-ride .market .card,.g-ticket-to-ride.g-ticket-to-ride .market #deck{max-width:100%;height:100%;width:auto;max-height:100%;min-height:0}
 .g-ticket-to-ride.g-ticket-to-ride .market .card:disabled{opacity:.62}
 .g-ticket-to-ride.g-ticket-to-ride #drawtickets{width:100%;min-height:29px!important;background:#d2af67!important;color:#342615!important}
 .g-ticket-to-ride.g-ticket-to-ride .desk .hand{height:100%;grid-auto-columns:minmax(38px,1fr);padding:0;align-items:center}
 .g-ticket-to-ride.g-ticket-to-ride .desk .hand .card{height:auto;max-height:100%;max-width:100%;padding:0}
 .g-ticket-to-ride.g-ticket-to-ride .tabs{margin:0 0 1px;gap:2px}
 .g-ticket-to-ride.g-ticket-to-ride .tabs button{flex:0 1 auto;min-height:19px!important;font-size:9px!important;padding:1px 3px!important}
 .g-ticket-to-ride.g-ticket-to-ride .tabs button[aria-pressed=true]{background:#b99556!important;color:#2b2118!important}
 .g-ticket-to-ride.g-ticket-to-ride #tickets{display:flex;align-items:stretch;gap:2px;overflow-x:auto;overflow-y:hidden;min-height:0;height:100%}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ticket{flex:0 0 105px;min-width:0;height:100%;margin:0;min-height:0;font:700 10px/1.05 system-ui!important;padding:2px 3px!important;overflow:hidden;white-space:normal}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ticket b{font-size:11px!important}
 .g-ticket-to-ride.g-ticket-to-ride #ticketPane{overflow:hidden!important}
 .g-ticket-to-ride.g-ticket-to-ride #logPane{overflow:auto}
 .g-ticket-to-ride.g-ticket-to-ride .bm-choices{z-index:6}
 .g-ticket-to-ride.g-ticket-to-ride .board .bm-mini{top:3px;right:3px}
}
@media(orientation:landscape) and (min-width:1000px) and (min-height:600px){
 .g-ticket-to-ride.g-ticket-to-ride .layout:not([hidden]){grid-template-rows:48px minmax(0,1fr) clamp(72px,14dvh,115px)}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-map-name:not([hidden]){height:44px}
 .g-ticket-to-ride.g-ticket-to-ride .player[data-ui-role]{font-size:13px!important;max-width:190px;flex-basis:190px}
 .g-ticket-to-ride.g-ticket-to-ride .player b{font-size:13px!important}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ticket{flex-basis:135px;font-size:12px!important}
}
`;
// T2 v0.9.5: dedicated landscape rail table, no permanent controls on map.
style.textContent+=`
.g-ticket-to-ride .ttr-map-tools{display:none}
.g-ticket-to-ride .ttr-ticket-card .ttr-endpoints{display:flex;flex-direction:column;min-width:0;flex:1;gap:2px}
.g-ticket-to-ride .ttr-ticket-card .ttr-endpoints span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g-ticket-to-ride .ttr-ticket-card .ttr-progress{font-size:9px;color:#6b4e2c;white-space:nowrap}
.g-ticket-to-ride .ttr-ticket-card.done .ttr-progress{color:#32683b}
.g-ticket-to-ride .ttr-ticket-card .ttr-ticket-points{align-self:center;font-weight:900;color:#513923}
.g-ticket-to-ride .bm-main image[href]{filter:drop-shadow(0 .8px .7px #2b251965)}
.g-ticket-to-ride .bm-main > g:first-child > image{filter:none}
.g-ticket-to-ride .bm-main g[transform] rect[rx="1.8"]{stroke:#5c4e38;stroke-width:.7}
@media(orientation:landscape) and (min-width:600px){
 .g-ticket-to-ride.g-ticket-to-ride{background:#493525!important}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-map-name:not([hidden]){display:none}
 .g-ticket-to-ride.g-ticket-to-ride .layout:not([hidden]){grid-template-columns:minmax(140px,1.03fr) minmax(0,2.6fr) minmax(78px,.52fr);grid-template-rows:clamp(35px,9dvh,48px) minmax(0,1fr) clamp(62px,16dvh,105px);padding:2px;gap:3px}
 .g-ticket-to-ride.g-ticket-to-ride .players{padding-left:96px;gap:4px;align-items:stretch}
 .g-ticket-to-ride.g-ticket-to-ride .player[data-ui-role]{flex:0 1 140px;max-width:170px;background:linear-gradient(120deg,var(--p),color-mix(in srgb,var(--p) 55%,#211b16))!important;border:1px solid #bda16e!important;border-radius:6px!important;box-shadow:inset 0 1px 0 #fff3!important;color:#fff!important;font-size:clamp(10px,1.15vw,13px)!important;padding:3px 4px!important}
 .g-ticket-to-ride.g-ticket-to-ride .player b{color:#fff!important;font-size:inherit!important}
 .g-ticket-to-ride.g-ticket-to-ride .player.active{outline:2px solid #ffdc85;outline-offset:-2px;box-shadow:0 0 5px #ffd174!important}
 .g-ticket-to-ride.g-ticket-to-ride .player .ttr-avatar[data-ui-role]{width:26px!important;height:26px!important;max-width:26px!important;padding:0!important;border-radius:50%}
 .g-ticket-to-ride.g-ticket-to-ride .status{padding-right:24px;background:#58412e;color:#ffedc2}
 .g-ticket-to-ride.g-ticket-to-ride .mapwrap{border:0;border-radius:3px;background:#a9c8cb}
 .g-ticket-to-ride.g-ticket-to-ride .board{background:#a9c8cb}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-map-tools{position:absolute;top:3px;left:5px;z-index:25;display:block;width:88px;color:#ffe8bc}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-map-tools summary{display:flex;flex-direction:column;justify-content:center;align-items:center;height:clamp(32px,8dvh,44px);list-style:none;cursor:pointer;border:1px solid #b18c53;border-radius:4px;background:#67482f;font:800 10px/1.2 system-ui;text-align:center;padding:2px}
 .g-ticket-to-ride .ttr-map-tools summary::-webkit-details-marker{display:none}
 .g-ticket-to-ride .ttr-map-tools summary small{font:9px system-ui;color:#ffe0a2}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-tools-body{position:absolute;top:calc(100% + 3px);left:0;width:min(260px,75vw);display:flex;flex-direction:column;gap:4px;padding:5px;border:1px solid #b18c53;border-radius:5px;background:#493525;box-shadow:0 3px 14px #0008}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-tools-body .mapbar,.g-ticket-to-ride.g-ticket-to-ride .ttr-tools-body .mapfoot{position:static;display:flex;flex-wrap:wrap;width:100%;max-width:none;border:0!important;background:none!important;padding:0}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-tools-body :is(button,select){min-height:34px!important;font-size:11px!important}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-tools-body #bm-direct{flex:1;width:auto;max-width:100%}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-tools-body #mapfocus{max-width:100%;flex:1}
 .g-ticket-to-ride.g-ticket-to-ride .ttr-market-panel[data-ui-role]{background:#60472e!important;border:1px solid #ae8957!important}
 .g-ticket-to-ride.g-ticket-to-ride .market{gap:3px;padding:1px}
 .g-ticket-to-ride.g-ticket-to-ride #drawtickets{min-height:31px!important;background:linear-gradient(#efcf8a,#b9914c)!important}
 .g-ticket-to-ride.g-ticket-to-ride .sidebar .panel[data-ui-role]{padding:2px!important;background:#304b5b!important}
 .g-ticket-to-ride.g-ticket-to-ride .tabs{height:20px;align-items:center;gap:3px}
 .g-ticket-to-ride.g-ticket-to-ride .tabs button,.g-ticket-to-ride.g-ticket-to-ride .tabs button[data-ui-role]{min-height:18px!important;padding:1px 5px!important;font:700 10px/1 system-ui!important;white-space:nowrap!important;border:1px solid #b18d55!important;border-image:none!important;outline:0!important}
 .g-ticket-to-ride.g-ticket-to-ride .tabs button[aria-pressed=true]{background:#e0bd77!important;color:#362719!important}
 .g-ticket-to-ride.g-ticket-to-ride #ticketPane{display:flex;flex-direction:column;min-height:0}
 .g-ticket-to-ride.g-ticket-to-ride #tickets{flex:1;height:auto;display:flex;overflow-x:auto;overflow-y:hidden;gap:3px;align-items:stretch;scrollbar-width:thin}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ttr-ticket-card{flex:0 0 clamp(106px,14vw,170px);height:100%;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:1fr auto;align-items:center;gap:1px 3px;margin:0;padding:3px 5px!important;background:var(--ttr-ticket) center/100% 100% no-repeat,#f1dfb6!important;border:1px solid #b18a4d!important;border-image:none!important;box-shadow:none!important;color:#352818!important;font:700 clamp(9px,1vw,12px)/1.1 system-ui!important;text-align:left}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ttr-ticket-card .ttr-endpoints{grid-column:1;grid-row:1;min-width:0;gap:1px}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ttr-ticket-card .ttr-ticket-points{grid-column:2;grid-row:1;font-size:clamp(13px,1.5vw,18px)!important;text-align:right}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ttr-ticket-card .ttr-progress{grid-column:1/-1;grid-row:2;padding:2px 4px;border-radius:3px;background:#c7b98b;color:#4a3b22;font-size:9px;overflow:hidden;text-overflow:ellipsis}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ttr-ticket-card.done .ttr-progress{background:#42734d;color:white}
 .g-ticket-to-ride.g-ticket-to-ride #tickets .ttr-ticket-card.picked{outline:2px solid #ffcc65;outline-offset:-2px}
 .g-ticket-to-ride.g-ticket-to-ride #tickets>.muted{flex:0 0 130px;white-space:normal;font-size:9px}
 .g-ticket-to-ride.g-ticket-to-ride #tickets>hr{display:none}
 .g-ticket-to-ride.g-ticket-to-ride .desk .hand{grid-auto-columns:minmax(35px,1fr);gap:3px}
 .g-ticket-to-ride.g-ticket-to-ride .desk .hand .card{max-height:100%;max-width:100%}
}
`;
// Legacy portrait artwork is never stretched into the new card format.
for(const [key,id] of [['frame','frame-train'],['ticket','frame-ticket'],['deck','back-train'],['ticketback','back-ticket']]){
 const u=artURL(id);if(!u)continue;root.style.setProperty('--ttr-'+key,'none');
 const im=new Image();im.onload=()=>{if(root.isConnected&&im.naturalWidth>im.naturalHeight)root.style.setProperty('--ttr-'+key,cssArt(id))};im.src=u;
}
const rotateHint=document.createElement('p');rotateHint.className='ttr-rotate-hint';rotateHint.textContent='가로 화면 권장 · 휴대폰을 돌리면 지도 중심 UI로 전환';root.querySelector('.ttr-choose').append(rotateHint);
let mapWidget=null,mapSignature='',mapLayout=null,mapFilter='all',mapKey='',mapSelect=null;
function board(){
 let [w,hg]=bounds(),map=m(),bg=artURL('map-'+s.mapId);
 let key=s.mapId+':'+!!bg+':'+w+'x'+hg;if(!layoutCache.has(key))layoutCache.set(key,ttrLayout(map,w,hg,!!bg));let layout=layoutCache.get(key);mapLayout=layout;
 let hostEl=root.querySelector('.board');hostEl.style.setProperty('--map-ratio',hg/w);
 if(!mapWidget||mapKey!==key){
  mapWidget?.destroy();hostEl.replaceChildren();mapKey=key;mapSignature='';
  mapWidget=mountBoardMap(hostEl,{width:w,height:hg,background:bg,compactRail:true,gestureEnabled:()=>!dragMaster?.active,onCamera(c){zoom=c.zoom;$('zoomlabel').textContent=Math.round(c.zoom*100)+'%';$('zoomlabel').title=['전체 지도','지역 확대','정밀 조작'][c.level];},onSelect(id,d){
   if(d.kind==='route'){mapTools.open=false;selected=d.routeId;claim();showAction('claim');}
   else if(m().rules.stations&&human()&&s.phase==='action'&&!s.drawn){selectedCity=d.cityId;station();showAction('station');}
  }});
  mapWidget.root.querySelector('.bm-main').id='map';
  if(!$('bm-filter')){const filter=document.createElement('select');filter.id='bm-filter';filter.setAttribute('aria-label','노선 필터');filter.innerHTML='<option value="all">전체 노선</option><option value="available">건설 가능</option><option value="mine">내 노선</option>';filter.onchange=()=>{mapFilter=filter.value;mapWidget?.setFilter(mapFilter);updateMapSelect()};mapBar.insertBefore(filter,$('minus'));
   mapSelect=document.createElement('select');mapSelect.id='bm-direct';mapSelect.setAttribute('aria-label','지도 대상 직접 선택');mapSelect.onchange=()=>{const id=mapSelect.value;mapSelect.value='';if(id)mapWidget?.select(id)};mapFoot.append(mapSelect);
   const hint=root.querySelector('.mapfoot span');if(hint)hint.textContent='핀치 확대 · 터치 후보 선택';
  }
  mapWidget.setFilter(mapFilter);
 }
 let t=map.tickets.find(t=>t.id===focusTicket),eligible=new Set(human()&&s.phase==='action'&&!s.drawn?TTRCore.claimOptions(s,meSeat).map(a=>a.route):[]);
 let signature=JSON.stringify([s.mapId,s.owners,s.stations,[...eligible].sort(),focusTicket,selected,human()&&s.phase==='action'&&!s.drawn]);if(signature===mapSignature)return;mapSignature=signature;
 let items=layout.routes.map(g=>{let {r,a,b}=g,owner=s.owners[r.id],built=owner!==undefined,col=built?pc[owner]:({black:'#41424b',gray:'#adada7',white:'#f9f4e6'}[r.color]||colors[r.color]);let label=a.ko+' – '+b.ko+' · '+r.length+'칸 '+labels[r.color]+(r.tunnel?' · 터널':'')+(r.ferry?' · 페리 '+r.ferry:'')+(built?' · '+nameOf(owner)+' 소유':'');if(r.lanes>1)label+=' · 복선 '+(r.lane+1);return {id:'route:'+r.id,routeId:r.id,kind:'route',points:g.samples.map(p=>({x:p.x,y:p.y})),slots:g.slots,color:col,label,built,mine:owner===meSeat,eligible:eligible.has(r.id),selected:selected===r.id,tunnel:!!r.tunnel,ferry:r.ferry||0,piece:built?artURL('piece-train-'+pieceColors[owner]):'',loco:artURL('symbol-locomotive')};});
 items.push(...layout.points.map(c=>{let o=s.stations[c.id];return{id:'city:'+c.id,cityId:c.id,kind:'node',x:c.x,y:c.y,label:c.ko,degree:map.routes.filter(r=>r.a===c.id||r.b===c.id).length,marked:!!t&&(c.id===t.a||c.id===t.b),color:o===undefined?'#fff4d5':pc[o],station:o!==undefined,stationImage:o===undefined?'':artURL('piece-station-'+pieceColors[o]),disabled:!(map.rules.stations&&human()&&s.phase==='action'&&!s.drawn)};}));
 mapWidget.setData(items);mapItems=items;updateMapSelect();
}
let mapItems=[];
function updateMapSelect(){if(!mapSelect)return;mapSelect.replaceChildren();const first=document.createElement('option');first.value='';first.textContent='노선 직접 선택';mapSelect.append(first);for(const d of mapItems){if(d.disabled||d.kind==='route'&&!(mapFilter==='all'||mapFilter==='available'&&d.eligible||mapFilter==='mine'&&d.mine))continue;const o=document.createElement('option');o.value=d.id;o.textContent=d.label;mapSelect.append(o);}}
function highlightTicket(id){if(ttrPortrait.matches&&ticketDisclosure.open)ticketDisclosure.open=false;focusTicket=focusTicket===id?null:id;board();for(let el of $('tickets').querySelectorAll('[data-ticket]'))el.classList.toggle('picked',el.dataset.ticket===focusTicket);$('mapfocus').textContent=focusTicket?'목적지 강조 해제':'목적지 강조 없음';if(focusTicket){let t=m().tickets.find(t=>t.id===focusTicket);$('mapfocus').textContent=ko(t.a)+' ↔ '+ko(t.b);mapWidget.focusPoints(mapLayout.points.filter(p=>p.id===t.a||p.id===t.b));if(ttrPortrait.matches)root.querySelector('.mapwrap').scrollIntoView({block:'nearest'});}}
function claim(){let r=m().routes.find(r=>r.id===selected);if(!r){$('claim').textContent='지도에서 노선 선택';return}let ok=human()&&s.phase==='action'&&!s.drawn&&TTRCore.open(s,r,meSeat)&&s.players[meSeat].trains>=r.length;let html=`${ko(r.a)} – ${ko(r.b)} · ${r.length}칸 ${labels[r.color]}${r.tunnel?' · 터널':''}${r.ferry?' · 필수 기관차 '+r.ferry:''}`;let opts=[];if(ok){if(m().rules.nordic)opts=TTRCore.claimOptions(s,meSeat).filter(a=>a.route===r.id).map(a=>({c:a.color,w:a.wild,sub:a.sub,pay:a.pay}));else for(let c of r.color==='gray'?TTR_COLORS:[r.color])for(let w=0;w<=r.length;w++)if(TTRCore.payment(s.players[meSeat].hand,r,c,w))opts.push({c,w,sub:0});}html+=opts.map((o,i)=>`<button data-ui-role="button-primary" data-pay="${i}">${labels[o.c]} ${r.length-o.w-o.sub} + 기관차 ${o.w}${o.sub?' + 대체 '+o.sub*(r.special9?4:3)+'장':''}</button>`).join('');if(!opts.length)html+='<div class="muted">현재 건설 불가</div>';$('claim').innerHTML=html;$('claim').querySelectorAll('[data-pay]').forEach(e=>e.onclick=()=>{let o=opts[+e.dataset.pay],a={type:'claim',route:r.id,color:o.c,wild:o.w,sub:o.sub};if(o.sub){let n=o.sub*(r.special9?4:3),rest=[...s.players[meSeat].hand];for(let c of [...Array(r.length-o.w-o.sub).fill(o.c),...Array(o.w).fill('wild')])rest.splice(rest.indexOf(c),1);let el=document.createElement('div');el.innerHTML='<p>대체 카드 '+n+'장 선택</p>'+rest.map((c,i)=>`<label class="ticket"><input type="checkbox" value="${i}"> ${labels[c]}</label>`).join('')+'<button data-ui-role="button-primary">지불 확정</button>'; $('claim').replaceChildren(el);el.querySelector('button').onclick=()=>{let extra=[...el.querySelectorAll('input:checked')].map(x=>rest[+x.value]);if(extra.length!==n){$('actionError').textContent='대체 카드 '+n+'장 선택 필요';return}act({...a,extra})};}else act(a)})}
function station(){let el=$('station');el.innerHTML='';if(!m().rules.stations)return;let cities=Object.values(m().cities),opts=human()?moves().filter(a=>a.type==='station'):[];el.innerHTML='<hr><b>기차역 건설</b><p class="muted">도시를 누르거나 선택</p><select id="stationcity"><option value="">도시 선택</option>'+cities.map(c=>`<option value="${c.id}" ${selectedCity===c.id?'selected':''} ${s.stations[c.id]!==undefined?'disabled':''}>${ko(c.id)}</option>`).join('')+'</select><div id="stationpay"></div>';$('stationcity').onchange=e=>{selectedCity=e.target.value;station()};let a=opts.filter(a=>a.city===selectedCity);$('stationpay').innerHTML=a.map((o,i)=>`<button data-ui-role="button-primary" data-st="${i}">${labels[o.color]} · 기관차 ${o.wild}</button>`).join('')||'<span class="muted">현재 선택 가능한 지불 없음</span>';$('stationpay').querySelectorAll('[data-st]').forEach(e=>e.onclick=()=>act(a[+e.dataset.st]))}
function tunnel(){let el=$('tunnel');el.innerHTML='';if(!human()||s.phase!=='tunnel')return;let t=s.tunnel,opts=moves();el.innerHTML='<hr><b>터널 추가 비용 '+t.extra+'장</b><p>'+t.revealed.map(c=>labels[c]).join(' / ')+'</p>'+opts.map((a,i)=>`<button data-ui-role="button-primary" data-tun="${i}">${a.type==='tunnel-cancel'?'포기 (턴 종료)': '추가 지불 · 기관차 '+a.wild}</button>`).join('');el.querySelectorAll('[data-tun]').forEach(e=>e.onclick=()=>act(opts[+e.dataset.tun]))}
function ticketRemaining(t){const map=m(),dist=new Map(Object.keys(map.cities).map(id=>[id,Infinity])),seen=new Set();dist.set(t.a,0);while(seen.size<dist.size){let u=null,best=Infinity;for(const [id,d] of dist)if(!seen.has(id)&&d<best){u=id;best=d}if(u===null)return Infinity;if(u===t.b)return best;seen.add(u);for(const r of map.routes){let v=r.a===u?r.b:r.b===u?r.a:null;if(!v||seen.has(v))continue;const owned=s.owners[r.id]===meSeat;if(!owned&&!TTRCore.open(s,r,meSeat))continue;const next=best+(owned?0:r.length);if(next<dist.get(v))dist.set(v,next)}}return Infinity}
function render(){let me=s.players[meSeat],active=human()&&s.phase==='action',legal=active?moves():[];$('players').innerHTML=s.players.map((p,i)=>`<div class="player ${s.turn===i&&s.phase!=='ended'?'active':''}" style="--p:${pc[i]}"><b>${escapeHTML(nameOf(i))}</b> · <span data-ba-major="score-total" data-ba-value="${p.score}">${p.score}</span>${m().rules.firstJourney?"/6장":"점"}<br>열차 ${p.trains} · 카드 ${p.handCount??p.hand.length}${m().rules.stations?' · 역 ' +(3-Object.values(s.stations).filter(x=>x===i).length):''}</div>`).join('');ctx.numberMotion?.paintSlots?.($('players'));let changed=Object.keys(s.owners).filter(id=>previousOwners[id]!==s.owners[id]);if(changed.length)lastRoutes=changed;previousOwners={...s.owners};if(focusTicket&&!me.tickets.includes(focusTicket))focusTicket=null;board();claim();station();tunnel();if(human()&&s.phase==='tunnel')showAction('tunnel');else if($('actionDialog').open&&(!human()||s.phase!=='action'))closeAction();$('stationButton').hidden=!m().rules.stations;$('stationButton').disabled=!active||!!s.drawn;$('mapfocus').textContent=focusTicket?ticketKo(m().tickets.find(t=>t.id===focusTicket)):'목적지 강조 없음';$('status').textContent=s.phase==='ended'?'게임 종료':`${s.turn===meSeat?'내 차례':escapeHTML(nameOf(s.turn))} · ${s.phase==='setup'?'시작 티켓 선택':s.phase==='tickets'?'추가 티켓 선택':s.phase==='tunnel'?'터널 추가 지불':s.drawn?'두 번째 카드 선택':'행동 선택'}${s.final!==null?' · 마지막 라운드':''}`;$('markettitle').textContent=m().rules.firstJourney?'열차 카드 뽑기':'공개 카드 / 덱';$('market').innerHTML=s.face.map((c,i)=>card(c,labels[c],`data-face="${i}" ${legal.some(a=>a.type==='draw'&&a.source==='face'&&a.index===i)?'':'disabled'}`)).join('')+`<button ${artURL('back-train')?'':'data-ui-role="button-primary" '}id="deck" ${legal.some(a=>a.type==='draw'&&a.source==='deck')?'':'disabled'}><span class="deck-count">덱 ${s.deckCount??(s.deck.length+s.discard.length)}장</span></button>`;$('market').querySelectorAll('[data-face]').forEach(e=>e.onclick=()=>act({type:'draw',source:'face',index:+e.dataset.face}));$('deck').onclick=()=>act({type:'draw',source:'deck'});$('hand').innerHTML=[...(m().rules.colors||TTR_COLORS),'wild'].map(c=>card(c,`${labels[c]} <strong>${me.hand.filter(x=>x===c).length}</strong>`,`data-ttr-color="${c}" ${active&&!s.drawn&&me.hand.includes(c)?'':'disabled'} aria-label="${labels[c]} ${me.hand.filter(x=>x===c).length}장"`)).join('');$('tickets').innerHTML=me.tickets.map(id=>{let t=m().tickets.find(t=>t.id===id),done=TTRCore.connected(m(),s.owners,meSeat,t.a,t.b);const rem=done?0:ticketRemaining(t);return `<button class="ticket ttr-ticket-card ${done?'done':''} ${focusTicket===id?'picked':''}" data-ticket="${id}" aria-label="${escapeHTML(ticketKo(t))}"><span class="ttr-endpoints"><span title="${escapeHTML(ko(t.a))}">${escapeHTML(ko(t.a))}</span><span title="${escapeHTML(ko(t.b))}">↳ ${escapeHTML(ko(t.b))}</span></span><b class="ttr-ticket-points">${m().rules.firstJourney?'':t.points}</b><span class="ttr-progress">${done?'✓ 완료':Number.isFinite(rem)?'최소 '+rem+'칸 남음':m().rules.stations?'자체 노선 막힘':'연결 경로 없음'}</span></button>`}).join('');if(m().rules.firstJourney){$('tickets').innerHTML+=`<hr><b>완수 ${me.score}/6</b>`+me.completed.map(id=>{let t=m().tickets.find(t=>t.id===id);return `<div class="ticket">✓ ${ticketKo(t)}</div>`}).join('')+(me.coast?'<div class="ticket">'+icon('coast-bonus','✓')+' 해안 횡단 보너스</div>':'');}if(m().rules.stations)$('tickets').innerHTML+='<div class="muted">✓는 내 노선 기준. 기차역 연결은 최종 정산에서 계산.</div>';$('tickets').querySelectorAll('[data-ticket]').forEach(el=>el.onclick=()=>highlightTicket(el.dataset.ticket));$('ticketCount').textContent=me.tickets.length+'장';ticketSummary.textContent='목적지·기록 '+me.tickets.length+'장';if(s.phase==='ended'&&ttrPortrait.matches)ticketDisclosure.open=true;$('drawtickets').textContent=m().rules.firstJourney?'목적지 2장 교체 (턴 종료)':'목적지 뽑기';$('drawtickets').disabled=!legal.some(a=>a.type===(m().rules.firstJourney?'replace-tickets':'tickets'));$('pending').innerHTML='';if(human()&&['setup','tickets'].includes(s.phase)){let min=Math.min(s.pending.length,s.phase==='setup'?m().rules.initialKeep:m().rules.ticketKeep);$('pending').innerHTML=`<p>최소 ${min}장 선택</p>`+s.pending.map((id,i)=>{let t=m().tickets.find(t=>t.id===id);return `<label class="ticket"><input type="checkbox" value="${id}" ${i<min?'checked':''}> ${ticketKo(t)} (${t.points}${t.kind==='long'?' · 장거리':''})</label>`}).join('')+'<button data-ui-role="button-primary" id="keep">선택 확정</button>';$('keep').onclick=()=>act({type:'keep',ids:[...$('pending').querySelectorAll('input:checked')].map(x=>x.value)});let check=()=>{$('keep').disabled=$('pending').querySelectorAll('input:checked').length<min};$('pending').querySelectorAll('input').forEach(e=>e.onchange=check);if((pendingAutoOpen||s.phase==='tickets')&&!$('ticketDialog').open)$('ticketDialog').showModal();if(!$('ticketDialog').open){let b=document.createElement('button');b.textContent='티켓 선택 열기';b.onclick=()=>{pendingAutoOpen=true;$('ticketDialog').showModal()};$('status').append(b)}}else if($('ticketDialog').open)$('ticketDialog').close();if(legal.some(a=>a.type==='pass'))$('status').innerHTML+='<button data-ui-role="button-secondary" id="pass">행동 불가 · 넘기기</button>';if($('pass'))$('pass').onclick=()=>act({type:'pass'});$('log').textContent='';for(let l of [...s.log].reverse().slice(0,25)){let d=document.createElement('div');d.textContent=`${nameOf(l.p)}: ${localLog(l.msg)}`;$('log').append(d)}$('result').hidden=s.phase!=='ended';$('resultTitle').hidden=s.phase!=='ended';if(s.result)$('result').textContent=m().rules.firstJourney?s.result.ranking.map(r=>`${s.result.winners.includes(r.player)?'🏆 ':''}${nameOf(r.player)}: ${r.total}장 (일반 ${r.regular}, 해안 횡단 ${r.coast?1:0})`).join('\n'):s.result.ranking.map(r=>`${nameOf(r.player)}: ${r.total}점 (노선 ${r.route}, 티켓 ${r.ticketPoints}, ${m().rules.nordic?"최다 티켓":"최장 "+r.longest+"칸"} +${r.bonus}${m().rules.stations?', 역 +'+r.stationPoints:''})`).join('\n');}
style.textContent+='\n.g-ticket-to-ride #hand [data-ttr-color]:not(:disabled){touch-action:none;cursor:grab}.g-ticket-to-ride .board.ttr-drag-target{outline:3px solid #eed38a;outline-offset:-3px}';
const dragAllowed=()=>human()&&s.phase==='action'&&!s.drawn&&!$('actionDialog').open&&!$('ticketDialog').open;
const dragTargets=t=>{if(!dragAllowed()||!s.players[meSeat].hand.includes(t.color))return [];const routes=new Set(moves().filter(a=>a.type==='claim'&&(t.color==='wild'?a.wild>0:a.color===t.color)).map(a=>a.route));return mapItems.filter(d=>d.kind==='route'&&routes.has(d.routeId)&&(mapFilter==='all'||mapFilter==='available'&&d.eligible||mapFilter==='mine'&&d.mine)).map(d=>({id:d.id,routeId:d.routeId}))};
const dragMaster=BoardDrag.mount(root,{
 selector:'#hand [data-ttr-color]',enabled:dragAllowed,revision:()=>[s?.turn,s?.turns,s?.phase,s?.drawn,s?.players[meSeat]?.hand.join(','),mapFilter].join(':'),anchor:'center',touchLift:24,
 source:n=>{const color=n.dataset.ttrColor;return dragTargets({color}).length?{color,label:labels[color]}:null},
 ghost:(t,n)=>BoardDrag.visualClone(n),
 target:(p,t)=>{const ts=dragTargets(t),hits=mapWidget?.hitTest(p,ts.map(a=>a.id))||[];return hits.length===1?ts.find(a=>a.id===hits[0].id)||null:hits.length>1?{ids:hits.map(a=>a.id)}:null},
 targets:dragTargets,key:a=>a.ids?a.ids.slice().sort().join('|'):a.id,validate:(t,a)=>{const ids=new Set(dragTargets(t).map(m=>m.id));return a.ids?a.ids.length>1&&a.ids.every(id=>ids.has(id)):ids.has(a.id)},
 preview:(t,a,v)=>root.querySelector('.board')?.classList.toggle('ttr-drag-target',!!a&&v.ok),
 commit:(t,a)=>{if(a.ids)return mapWidget.chooseCandidates(a.ids,id=>dragTargets(t).some(m=>m.id===id));if(!dragTargets(t).some(m=>m.id===a.id))return false;mapWidget.select(a.id);return selected===a.routeId&&$('actionDialog').open}
});
// Native portrait disclosure preserves the original ticket/record nodes and their listeners.
const ttrPortrait=matchMedia('(max-width:700px) and (orientation:portrait)'),ticketSide=root.querySelector('.sidebar'),ticketPanel=ticketSide.querySelector('.panel'),drawTicketButton=$('drawtickets');
const ticketDisclosure=document.createElement('details');ticketDisclosure.className='ttr-ticket-disclosure';
const ticketSummary=document.createElement('summary');ticketSummary.textContent='목적지·기록';ticketDisclosure.append(ticketSummary);
const ttrLandscape=matchMedia('(orientation:landscape) and (min-width:600px)');
const mapTools=document.createElement('details');mapTools.className='ttr-map-tools';mapTools.hidden=true;const mapToolsSummary=document.createElement('summary');const mapToolsTitle=document.createElement('b');mapToolsTitle.textContent='철도 지도';const mapToolsHint=document.createElement('small');mapToolsHint.textContent='지도 도구 ▾';mapToolsSummary.append(mapToolsTitle,mapToolsHint);const mapToolsBody=document.createElement('div');mapToolsBody.className='ttr-tools-body';mapTools.append(mapToolsSummary,mapToolsBody);root.append(mapTools);const mapWrap=root.querySelector('.mapwrap'),mapBar=mapWrap.querySelector('.mapbar'),mapFoot=mapWrap.querySelector('.mapfoot');
const syncTicketPresentation=()=>{if(ttrLandscape.matches){mapToolsBody.append(mapBar,mapFoot);mapTools.hidden=!s;}else{mapTools.open=false;mapTools.hidden=true;mapWrap.prepend(mapBar);mapWrap.append(mapFoot);}
 if(ttrPortrait.matches){if(ticketPanel.parentNode!==ticketDisclosure){ticketSide.append(ticketDisclosure);ticketDisclosure.append(ticketPanel);ticketDisclosure.open=!!(s&&s.phase==='ended')}ticketSide.append(drawTicketButton)}
 else {if(ticketPanel.parentNode===ticketDisclosure){ticketSide.append(ticketPanel);ticketDisclosure.remove()}(ttrLandscape.matches?root.querySelector('.ttr-market-panel'):$('ticketPane')).append(drawTicketButton)}
};
let layoutFrame=0;const syncLandscape=()=>{syncTicketPresentation();if(s&&!destroyed){cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(()=>{if(!destroyed)board()})}};const resizeMap=new ResizeObserver(()=>{if(s&&!destroyed&&ttrLandscape.matches){cancelAnimationFrame(layoutFrame);layoutFrame=requestAnimationFrame(()=>{if(!destroyed)board()})}});resizeMap.observe(mapWrap);ttrPortrait.addEventListener('change',syncTicketPresentation);ttrLandscape.addEventListener('change',syncLandscape);syncTicketPresentation();
$('start').onclick=start;$('drawtickets').onclick=()=>act({type:m().rules.firstJourney?'replace-tickets':'tickets'});$('plus').onclick=()=>{if(!dragMaster.active)mapWidget?.zoomBy(1.35)};$('minus').onclick=()=>{if(!dragMaster.active)mapWidget?.zoomBy(1/1.35)};$('fit').onclick=()=>{if(!dragMaster.active)mapWidget?.reset()};$('mapfocus').onclick=()=>{if(focusTicket)highlightTicket(focusTicket)};$('stationButton').onclick=()=>{station();showAction('station')};$('actionClose').onclick=closeAction;$('actionDialog').addEventListener('cancel',e=>{if(s.phase==='tunnel'&&human())e.preventDefault()});$('ticketDialog').addEventListener('cancel',e=>e.preventDefault());$('actionDialog').addEventListener('click',e=>{if(e.target===$('actionDialog')&&s.phase!=='tunnel')closeAction()});$('tabTickets').onclick=()=>switchTab('tickets');$('tabLog').onclick=()=>switchTab('log');function switchTab(which){$('ticketPane').hidden=which!=='tickets';$('logPane').hidden=which!=='log';$('tabTickets').setAttribute('aria-pressed',which==='tickets');$('tabLog').setAttribute('aria-pressed',which==='log')};for(let id of validMaps(ctx.players.length)){let o=document.createElement('option');o.value=id;o.textContent=TTR_MAPS[id].name;$('edition').append(o)}const editionArt=document.createElement('div');editionArt.className='edition-art';const edIds={'usa-2004':'usa','europe-2005':'europe','nordic-2007':'nordic','first-journey-us':'first-journey'};for(const id of validMaps(ctx.players.length)){let b=document.createElement('button');b.type='button';b.dataset.edition=id;let u=artURL('edition-'+edIds[id]);if(u){let im=new Image();im.src=u;im.alt='';b.append(im)}let label=document.createElement('span');label.textContent=TTR_MAPS[id].name;b.append(label);b.onclick=()=>{$('edition').value=id;syncEdition()};editionArt.append(b)}function syncEdition(){for(const b of editionArt.children)b.setAttribute('aria-pressed',String(b.dataset.edition===$('edition').value))}$('edition').onchange=syncEdition;syncEdition();if([...editionArt.children].some(b=>b.querySelector('img')))root.querySelector('.ttr-choose').append(editionArt);if(host){offs.push(net.onMove((seat,a)=>{if(destroyed||finished||!remote(seat)||!remoteMoveOK(s,seat,a))return false;perform(a,seat);update();return true;}),net.on('lost',()=>{if(!destroyed&&!finished&&s){render();afterRender();schedule();}}),net.on('restored',()=>{if(!destroyed&&!finished&&s){render();afterRender();schedule();}}));}
if(guest){root.querySelector('.ttr-choose').hidden=true;let banner=root.querySelector('.ttr-map-name');banner.hidden=false;banner.textContent='방장 지도 선택 대기';const receive=(v,rev)=>{if(destroyed||finished||lost||!v||rev<=lastRev)return;let initial=!s,prior=!initial&&rev===lastRev+1?ttrFxSnapshot():null;lastRev=rev;s=v;waiting=false;selected=null;selectedCity=null;closeAction();if(initial)enter();else{render();afterRender();if(prior)presentTtr(prior,null,null)}};offs.push(net.on('view',receive),net.on('reject',()=>{if(destroyed||finished||!s)return;waiting=false;render();afterRender();$('status').append(document.createTextNode(' · 행동 거절, 다시 선택'));}),net.on('note',(kind,d)=>{if(destroyed||finished||!s||!d||kind!=='say'||d.seat===meSeat||!ctx.players[d.seat]||typeof d.t!=='string')return;displaySpeech(d.seat,d.t);let el=$('players').children[d.seat];if(el){el.querySelector('.ttr-speech')?.remove();let line=document.createElement('span');line.className='ttr-speech';line.dataset.uiRole='bubble-speech';line.dataset.ttrSpeech=d.seat;line.textContent=d.t;el.append(line)}}),net.on('end',r=>finishNet(r)),net.on('lost',()=>{if(destroyed||finished)return;lost=true;waiting=false;if(s){closeAction();if($('ticketDialog').open)$('ticketDialog').close();render();afterRender()}else banner.textContent='연결 종료';}));if(net.view)receive(net.view,net.rev);}
else if(!host&&ctx.resumeState){s=JSON.parse(JSON.stringify(ctx.resumeState));enter()}return {destroy(){ttrPortrait.removeEventListener('change',syncTicketPresentation);ttrLandscape.removeEventListener('change',syncLandscape);resizeMap.disconnect();cancelAnimationFrame(layoutFrame);dragMaster.destroy();mapWidget?.destroy();offs.forEach(f=>f?.());destroyed=true;clearTimeout(timer);try{detachMaterial?.()}catch{};for(let t of speechTimers.values())clearTimeout(t);for(let d of root.querySelectorAll('dialog[open]'))d.close();for(const u of ownedURLs)URL.revokeObjectURL(u);root.remove()}};


}

// MOBILE UI RESET stage 7: native portrait only.
const MOBILE_PORTRAIT_CSS = `
@media(max-width:700px) and (orientation:portrait){
.g-ticket-to-ride.g-ticket-to-ride{box-sizing:border-box;min-height:calc(100dvh - 12px - env(safe-area-inset-top) - env(safe-area-inset-bottom))!important;overflow:visible}
.g-ticket-to-ride.g-ticket-to-ride .ttr-map-name{padding:3px 43px 3px 4px;font-size:12px;min-height:32px}
.g-ticket-to-ride.g-ticket-to-ride .layout:not([hidden]){display:flex;flex-direction:column;box-sizing:border-box;min-height:calc(100dvh - 46px - env(safe-area-inset-top) - env(safe-area-inset-bottom));height:auto;gap:4px;padding:4px}
.g-ticket-to-ride.g-ticket-to-ride .players{gap:3px;overflow:visible}
.g-ticket-to-ride.g-ticket-to-ride .player{position:relative;min-width:0!important;padding:3px!important;border-left-width:3px;font-size:10px;line-height:1.25;overflow-wrap:anywhere}
.g-ticket-to-ride.g-ticket-to-ride .player .ttr-avatar{max-width:24px;width:24px;height:24px;margin-right:2px}
.g-ticket-to-ride.g-ticket-to-ride .player .ttr-speech[data-ttr-speech]{position:absolute!important;top:calc(100% - 1px);left:0;width:clamp(90px,33vw,140px);max-height:4.2em;z-index:30!important;background:#efe0bd;color:#28261d;padding:4px!important;border-radius:6px;overflow:hidden;pointer-events:none!important;box-shadow:0 3px 8px #0007}
.g-ticket-to-ride.g-ticket-to-ride .player:last-child .ttr-speech[data-ttr-speech]{left:auto;right:0}
.g-ticket-to-ride.g-ticket-to-ride .status{min-height:24px;padding:3px 4px;gap:4px;font-size:11px}
.g-ticket-to-ride.g-ticket-to-ride .mapwrap{flex:1 0 auto;min-height:0}
.g-ticket-to-ride.g-ticket-to-ride .mapbar{gap:3px;padding:3px;justify-content:flex-end}
.g-ticket-to-ride.g-ticket-to-ride .mapbar button{min-width:34px!important;min-height:44px!important;padding:3px 5px!important}
.g-ticket-to-ride.g-ticket-to-ride .mapbar select{min-height:44px;max-width:100px}
.g-ticket-to-ride.g-ticket-to-ride .board{height:clamp(280px,45dvh,520px)!important;flex:1 0 auto;min-height:0}
.g-ticket-to-ride.g-ticket-to-ride .board .bm-mini{width:82px!important;height:56px!important;top:4px;right:4px}
.g-ticket-to-ride.g-ticket-to-ride .mapfoot{gap:3px;padding:3px 4px;font-size:10px}
.g-ticket-to-ride.g-ticket-to-ride .mapfoot #bm-direct{min-height:38px}
.g-ticket-to-ride.g-ticket-to-ride .desk{gap:3px}
.g-ticket-to-ride.g-ticket-to-ride .desk .panel,.g-ticket-to-ride.g-ticket-to-ride .sidebar .panel{padding:3px!important}
.g-ticket-to-ride.g-ticket-to-ride .panelhead{gap:3px;margin:0 0 3px;font-size:11px}
.g-ticket-to-ride.g-ticket-to-ride .desk .market,.g-ticket-to-ride.g-ticket-to-ride .desk .hand{display:flex;flex-wrap:nowrap;justify-content:safe center;gap:3px;overflow-x:auto;padding:2px 0;scrollbar-width:thin;max-width:100%}
.g-ticket-to-ride.g-ticket-to-ride .desk .market .card,.g-ticket-to-ride.g-ticket-to-ride .desk .hand .card,.g-ticket-to-ride.g-ticket-to-ride .desk .market #deck{flex:0 0 clamp(48px,14vw,66px);width:clamp(48px,14vw,66px);max-width:none!important}
.g-ticket-to-ride.g-ticket-to-ride .sidebar{gap:3px}
.g-ticket-to-ride.g-ticket-to-ride .tabs{margin:0 0 3px;gap:3px}
.g-ticket-to-ride.g-ticket-to-ride .tabs button{min-height:44px;padding:3px}
.g-ticket-to-ride.g-ticket-to-ride #tickets,.g-ticket-to-ride.g-ticket-to-ride #log{max-height:96px;overflow:auto}
.g-ticket-to-ride.g-ticket-to-ride .ticket{padding:5px;margin:2px 0}
.g-ticket-to-ride.g-ticket-to-ride #actionDialog{max-height:55dvh}
/* Keep the full map and both original card rows; fold only supplementary ticket/log detail. */
.g-ticket-to-ride.g-ticket-to-ride .sidebar{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start;gap:4px}
.g-ticket-to-ride.g-ticket-to-ride .ttr-ticket-disclosure{min-width:0}
.g-ticket-to-ride.g-ticket-to-ride .ttr-ticket-disclosure[open]{grid-column:1/-1}
.g-ticket-to-ride.g-ticket-to-ride .ttr-ticket-disclosure>summary{min-height:44px;display:flex;align-items:center;padding:5px 8px;background:#354237;border:1px solid #827357;border-radius:5px;color:var(--gold);font-size:12px;font-weight:800;cursor:pointer}
.g-ticket-to-ride.g-ticket-to-ride .sidebar>#drawtickets{margin:0;min-height:44px;padding:4px;font-size:12px}
.g-ticket-to-ride.g-ticket-to-ride .ttr-ticket-disclosure[open]+#drawtickets{grid-column:1/-1}
.g-ticket-to-ride.g-ticket-to-ride .ttr-ticket-disclosure #tickets,.g-ticket-to-ride.g-ticket-to-ride .ttr-ticket-disclosure #log{max-height:30dvh}
.g-ticket-to-ride.g-ticket-to-ride .desk .panelhead .muted{font-size:10px}
.g-ticket-to-ride.g-ticket-to-ride .desk .panelhead{margin-bottom:1px}
.g-ticket-to-ride.g-ticket-to-ride .desk .market,.g-ticket-to-ride.g-ticket-to-ride .desk .hand{padding-top:1px;padding-bottom:1px}
.g-ticket-to-ride.g-ticket-to-ride .mapfoot{padding:2px 3px}
}
`;
