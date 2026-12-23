import {BoardDrag} from '../../sdk/src/board-drag.js';
import {mountBoardMap} from '../../sdk/src/board-space-map.js';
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

const meta={id:'ticket-to-ride',name:'티켓 투 라이드 컬렉션',version:'0.10.24',compatVersion:1,net:{guests:3},players:{min:2,max:5},minutes:45,campaign:null,autosave:{schema:1}};
const TTR_ART_COORDS={"usa-2004":{"van":[8,5],"sea":[8,15],"por":[5,24],"sf":[5,48],"los":[10,61],"cal":[23,7],"hel":[23,22],"sal":[22,42],"las":[17,53],"pho":[23,62],"win":[47,7],"dul":[60,24],"oma":[47,40],"den":[34,43],"kan":[49,49],"okl":[47,61],"sant":[33,56],"elp":[33,71],"dal":[49,72],"hou":[52,79],"sau":[73,23],"chi":[65,40],"stl":[61,50],"lit":[59,65],"no":[64,80],"tor":[82,29],"pit":[80,39],"nas":[69,56],"atl":[77,67],"mon":[91,20],"bos":[95,30],"ny":[91,38],"was":[87,48],"ral":[85,59],"cha":[83,69],"mia":[83,93]},"europe-2005":{"edi":[20,22],"lon":[25,40],"die":[22,50],"bre":[12,53],"par":[26,54],"pam":[20,68],"mad":[10,77],"lis":[3,84],"cad":[10,91],"bar":[21,79],"ams":[33,42],"bru":[32,48],"ess":[39,43],"fra":[38,52],"muc":[43,58],"zur":[36,62],"mar":[30,70],"ven":[45,69],"rom":[45,83],"bri":[48,88],"pal":[41,95],"sto":[52,27],"kob":[43,35],"ber":[48,43],"wie":[49,57],"bud":[57,62],"zag":[50,68],"sar":[56,75],"sof":[64,81],"ath":[61,94],"rig":[66,30],"dan":[57,40],"wil":[72,38],"war":[62,48],"buc":[67,68],"con":[69,85],"ang":[82,88],"smy":[72,94],"pet":[76,17],"mos":[92,30],"smo":[83,43],"kyi":[76,54],"kha":[85,57],"ros":[91,64],"sev":[79,71],"soc":[90,73],"erz":[93,84]},"nordic-2007":{"hon":[69,5],"kir":[81,8],"mur":[94,14],"tro":[58,12],"nar":[46,19],"kiru":[59,22],"rov":[73,24],"bod":[56,31],"tor":[65,29],"oul":[69,39],"kaj":[82,40],"lie":[89,45],"kuo":[78,48],"ima":[89,54],"moi":[37,33],"ume":[46,47],"vaa":[62,51],"ost":[37,48],"sun":[44,55],"trd":[23,48],"and":[17,55],"lil":[25,61],"ber":[8,61],"sta":[10,66],"kri":[17,67],"osl":[28,68],"ore":[33,72],"got":[27,76],"sto":[45,62],"nor":[41,71],"kar":[36,79],"alb":[13,72],"aar":[14,79],"kob":[23,84],"tam":[71,56],"lah":[82,59],"tur":[65,61],"hel":[75,65],"tal":[77,70]},"first-journey-us":{"sea":[6,12],"sf":[4,47],"los":[9,64],"cal":[25,8],"hel":[26,22],"sal":[23,43],"alb":[34,65],"den":[35,46],"win":[46,8],"dul":[58,24],"kan":[49,49],"dal":[48,73],"chi":[65,42],"mon":[90,20],"ny":[91,38],"was":[87,50],"atl":[77,68],"no":[60,82],"mia":[82,95]}};
const TTR_KO={"usa-2004":{"van":"밴쿠버","sea":"시애틀","por":"포틀랜드","sf":"샌프란시스코","los":"로스앤젤레스","cal":"캘거리","hel":"헬레나","sal":"솔트레이크시티","las":"라스베이거스","pho":"피닉스","win":"위니펙","dul":"덜루스","oma":"오마하","den":"덴버","kan":"캔자스시티","okl":"오클라호마시티","sant":"샌타페이","elp":"엘패소","dal":"댈러스","hou":"휴스턴","sau":"수세인트마리","chi":"시카고","stl":"세인트루이스","lit":"리틀록","no":"뉴올리언스","tor":"토론토","pit":"피츠버그","nas":"내슈빌","atl":"애틀랜타","mon":"몬트리올","bos":"보스턴","ny":"뉴욕","was":"워싱턴","ral":"롤리","cha":"찰스턴","mia":"마이애미"},"europe-2005":{"edi":"에든버러","lon":"런던","die":"디에프","bre":"브레스트","par":"파리","pam":"팜플로나","mad":"마드리드","lis":"리스본","cad":"카디스","bar":"바르셀로나","ams":"암스테르담","bru":"브뤼셀","ess":"에센","fra":"프랑크푸르트","muc":"뮌헨","zur":"취리히","mar":"마르세유","ven":"베네치아","rom":"로마","bri":"브린디시","pal":"팔레르모","sto":"스톡홀름","kob":"코펜하겐","ber":"베를린","wie":"빈","bud":"부다페스트","zag":"자그레브","sar":"사라예보","sof":"소피아","ath":"아테네","rig":"리가","dan":"단치히","wil":"빌노","war":"바르샤바","buc":"부쿠레슈티","con":"콘스탄티노플","ang":"앙카라","smy":"스미르나","pet":"페트로그라드","mos":"모스크바","smo":"스몰렌스크","kyi":"키이우","kha":"하르키우","ros":"로스토프","sev":"세바스토폴","soc":"소치","erz":"에르주룸"},"nordic-2007":{"hon":"호닝스보그","kir":"시르케네스","mur":"무르만스크","tro":"트롬쇠","nar":"나르비크","kiru":"키루나","rov":"로바니에미","bod":"보덴","tor":"토르니오","oul":"오울루","kaj":"카야니","lie":"리에크사","kuo":"쿠오피오","ima":"이마트라","moi":"모이라나","ume":"우메오","vaa":"바사","ost":"외스테르순드","sun":"순스발","trd":"트론헤임","and":"온달스네스","lil":"릴레함메르","ber":"베르겐","sta":"스타방에르","kri":"크리스티안산","osl":"오슬로","ore":"외레브로","got":"예테보리","sto":"스톡홀름","nor":"노르셰핑","kar":"칼스크로나","alb":"올보르","aar":"오르후스","kob":"코펜하겐","tam":"탐페레","lah":"라흐티","tur":"투르쿠","hel":"헬싱키","tal":"탈린"},"first-journey-us":{"van":"밴쿠버","sea":"시애틀","por":"포틀랜드","sf":"샌프란시스코","los":"로스앤젤레스","cal":"캘거리","hel":"헬레나","sal":"솔트레이크시티","las":"라스베이거스","pho":"피닉스","win":"위니펙","dul":"덜루스","oma":"오마하","den":"덴버","kan":"캔자스시티","okl":"오클라호마시티","sant":"샌타페이","elp":"엘패소","dal":"댈러스","hou":"휴스턴","sau":"수세인트마리","chi":"시카고","stl":"세인트루이스","lit":"리틀록","no":"뉴올리언스","tor":"토론토","pit":"피츠버그","nas":"내슈빌","atl":"애틀랜타","mon":"몬트리올","bos":"보스턴","ny":"뉴욕","was":"워싱턴","ral":"롤리","cha":"찰스턴","mia":"마이애미","alb":"앨버커키"}};
function ttrCityKo(map,id){return TTR_KO[map.id]?.[id]||map.cities[id]?.name||id}
function ttrLayout(map,w,h,withArt){
 const first=!!map.rules.firstJourney,cityR=first?7:5.7,trackH=first?12.5:10.4,fs=first?15:13.8,TAU=2*Math.PI;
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

function mount(container,ctx){const root=document.createElement("section");root.className="g-ticket-to-ride";const style=document.createElement("style");style.textContent="\n.g-ticket-to-ride{--gold:#e4c38c;--ink:#fff1d7;--muted:#d2c3ae;position:fixed!important;inset:0!important;width:auto!important;height:auto!important;min-height:0!important;max-height:none!important;max-width:none!important;margin:0!important;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)!important;overflow:hidden;isolation:isolate;background:repeating-linear-gradient(2deg,#0000 0 3px,#170b0520 4px,#0000 6px),repeating-linear-gradient(0deg,#0000 0 36px,#2b140d55 37px,#b57b3b18 39px),radial-gradient(ellipse at 44% 20%,#754c2b,#432719 86%)!important;color:var(--ink);font:12px/1.2 system-ui,sans-serif!important;box-sizing:border-box}\nbody:has(.g-ticket-to-ride) .gamebar,body:has(.g-ticket-to-ride) [data-ba-layout-controls]{display:none!important}\nbody:has(.g-ticket-to-ride){overflow:hidden}\n.g-ticket-to-ride *{box-sizing:border-box}\n.g-ticket-to-ride [hidden]{display:none!important}\n.g-ticket-to-ride button,.g-ticket-to-ride select{font:inherit;color:#fff1d7;background:#634a35;border:1px solid #b28d58;border-image:none!important;border-radius:5px;box-shadow:none;min-width:0;min-height:0;padding:6px;cursor:pointer;white-space:normal}\n.g-ticket-to-ride button:disabled{cursor:default;opacity:.55}\n.g-ticket-to-ride button:focus-visible,.g-ticket-to-ride select:focus-visible{outline:2px solid #ffdc84;outline-offset:-2px}\n.g-ticket-to-ride .primary,.g-ticket-to-ride #drawtickets{background:linear-gradient(#f3d697,#bc924e);color:#342718;font-weight:800}\n.g-ticket-to-ride .ttr-choose{height:100%;overflow:auto;padding:20px;text-align:center;max-width:650px;margin:auto}\n.g-ticket-to-ride .settings{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}\n.g-ticket-to-ride .edition-art{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}\n.g-ticket-to-ride .edition-art button{position:relative;aspect-ratio:3/2;overflow:hidden;padding:0}\n.g-ticket-to-ride .edition-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}\n.g-ticket-to-ride .edition-art span{position:absolute;inset:auto 0 0;background:#231b16d9;padding:5px}\n.g-ticket-to-ride .edition-art [aria-pressed=true]{outline:2px solid #ffcf74}\n.g-ticket-to-ride .ttr-map-name{padding:10px;text-align:center}\n.g-ticket-to-ride:has(.layout:not([hidden])) .ttr-map-name{display:none!important}\n.g-ticket-to-ride .layout{position:relative;display:grid;height:100%;min-height:0;width:100%;min-width:0;margin:0;padding:4px;gap:4px;--top:clamp(39px,10dvh,68px);--bottom:clamp(58px,17dvh,124px);grid-template-columns:clamp(96px,14.5%,188px) minmax(0,1fr) clamp(78px,13%,174px);grid-template-rows:var(--top) minmax(0,1fr) var(--bottom);overflow:hidden}\n.g-ticket-to-ride .ttr-top{grid-column:1/-1;display:flex;align-items:stretch;gap:4px;min-width:0;padding-right:42px}\n.g-ticket-to-ride .ttr-map-tools{position:relative;flex:0 0 clamp(76px,15vw,185px);min-width:0;z-index:15}\n.g-ticket-to-ride .ttr-map-tools summary{display:flex;flex-direction:column;justify-content:center;align-items:center;height:100%;border:0;border-radius:0;background:transparent;text-align:left;align-items:flex-start;padding:2px 5px;cursor:pointer;list-style:none;font-size:clamp(9px,1.3vw,13px)}\n.g-ticket-to-ride .ttr-map-tools summary::-webkit-details-marker{display:none}\n.g-ticket-to-ride .ttr-map-tools summary small{font-size:9px;color:#e9c998}\n.g-ticket-to-ride .ttr-tools-body{position:absolute;top:100%;left:0;min-width:220px;max-width:80vw;max-height:65dvh;overflow:auto;background:#493525;padding:7px;border:1px solid #b89561;border-radius:6px;box-shadow:0 5px 15px #0008}\n.g-ticket-to-ride .mapbar,.g-ticket-to-ride .mapfoot{display:flex;align-items:center;flex-wrap:wrap;gap:4px;padding:4px 0}\n.g-ticket-to-ride .mapbar strong,.g-ticket-to-ride .mapfoot span{display:none}\n.g-ticket-to-ride .mapbar button,.g-ticket-to-ride .mapfoot button,.g-ticket-to-ride .mapbar select,.g-ticket-to-ride .mapfoot select{min-height:34px}\n.g-ticket-to-ride #bm-direct{width:100%;max-width:100%}\n.g-ticket-to-ride .players{flex:1;display:flex;gap:4px;min-width:0;align-items:stretch}\n.g-ticket-to-ride .player{position:relative;display:flex;align-items:center;gap:4px;flex:1;max-width:200px;min-width:0;padding:3px 5px;border:1px solid #e1c38e;border-radius:5px;color:#fff;background:linear-gradient(115deg,var(--p),color-mix(in srgb,var(--p) 65%,#251f19))!important;box-shadow:inset 0 1px #fff3;font-size:clamp(9px,1.3vw,16px)}\n.g-ticket-to-ride .player.active{outline:2px solid #ffdf7a;outline-offset:-2px;box-shadow:0 0 7px #ffdc85}\n.g-ticket-to-ride .player .ttr-pinfo{min-width:0;flex:1}\n.g-ticket-to-ride .player b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:800 1em/1.1 system-ui;color:white}\n.g-ticket-to-ride .ttr-stats{display:flex;gap:4px;white-space:nowrap;font-size:.9em;font-variant-numeric:tabular-nums;overflow:hidden}\n.g-ticket-to-ride .ttr-avatar{display:flex;flex:0 0 clamp(20px,3.5vw,36px);width:clamp(20px,3.5vw,36px);aspect-ratio:1;align-items:center;justify-content:center;overflow:hidden;border-radius:50%;background:#0002}\n.g-ticket-to-ride .ttr-avatar .av{width:100%!important;height:100%!important;max-width:100%;max-height:100%;border-radius:50%}\n.g-ticket-to-ride .ttr-speech[data-ttr-speech]{position:absolute;top:100%;left:0;z-index:10;min-width:90px;width:clamp(100px,20vw,180px);padding:5px;background:#f7e7c5;color:#392a20;border-radius:5px;font-size:11px;pointer-events:none;max-height:4em;overflow:hidden}\n.g-ticket-to-ride .player:last-child .ttr-speech{left:auto;right:0}\n.g-ticket-to-ride .status{display:flex;align-items:center;justify-content:center;flex:0 0 auto;min-height:0;min-width:0;font-size:clamp(8px,1.05vw,12px);color:#ffdf91;overflow:auto}\n.g-ticket-to-ride .status button{padding:3px}\n.g-ticket-to-ride .mapwrap{grid-column:2;grid-row:2;position:relative;min-width:0;min-height:0;overflow:hidden;background:#aacacf;border:1px solid #e0b575;border-radius:8px;box-shadow:0 0 0 1px #68432a,0 2px 5px #140c08aa}\n.g-ticket-to-ride .board{position:absolute;inset:0;min-width:0;min-height:0;overflow:hidden;display:flex;background:transparent}\n.g-ticket-to-ride .bm-root,.g-ticket-to-ride .bm-stage{position:relative;display:flex;flex:1;min-height:0;min-width:0;width:100%;height:100%;overflow:hidden;touch-action:none;overscroll-behavior:contain}\n.g-ticket-to-ride .bm-main{display:block;width:100%;height:100%;touch-action:none;user-select:none}\n.g-ticket-to-ride .bm-main rect[fill=\"#f7efda\"]{opacity:.05}\n.g-ticket-to-ride .bm-main > g:last-child rect[fill=\"#fff4db\"]{fill-opacity:0;stroke:none}\n.g-ticket-to-ride .bm-main > g:last-child text{paint-order:stroke;stroke:#fff5dc;stroke-width:1.7;stroke-linejoin:round;font-family:system-ui,sans-serif}\n.g-ticket-to-ride .bm-main circle[r=\"5.5\"]{r:4px;fill:#c8a164;stroke:#6e4929;stroke-width:1.1px}\n.g-ticket-to-ride .bm-main circle[r=\"6.7\"]{r:5px}\n.g-ticket-to-ride .bm-main .ttr-rail-empty>path:nth-child(2){stroke-width:.65;opacity:.28}\n.g-ticket-to-ride .bm-main .ttr-rail-empty>g>rect{fill:var(--rail);fill-opacity:.94;stroke:var(--rail-edge,#514634);stroke-width:1.15;stroke-opacity:1}\n.g-ticket-to-ride .bm-main .ttr-rail-blocked>g{opacity:.38}\n.g-ticket-to-ride .bm-main .ttr-rail-built>path:nth-child(2){stroke-width:1.4;opacity:.7}\n.g-ticket-to-ride .bm-main .ttr-rail-built>g>rect{fill:var(--rail);stroke:#281c13;stroke-width:1.6;filter:drop-shadow(0 1.8px 1px #342419aa)}\n.g-ticket-to-ride .bm-main .ttr-rail-built>g>image{filter:drop-shadow(0 1.5px .8px #3424199c)}\n.g-ticket-to-ride .bm-main .ttr-rail-available>g>rect{stroke-width:1.9}\n.g-ticket-to-ride .bm-main .ttr-rail-available>path:first-child{opacity:.22}\n.g-ticket-to-ride .bm-main .ttr-rail-selected>path:first-child{opacity:1;stroke-width:8}\n.g-ticket-to-ride .bm-mini{position:absolute;top:4px;right:4px;width:74px!important;height:50px!important;min-height:0;background:#e4dcc0;border:1px solid #74694b;border-radius:4px;touch-action:none;cursor:pointer}\n.g-ticket-to-ride .bm-choices{position:absolute;bottom:4px;left:4px;right:4px;display:grid;gap:4px;max-height:70%;overflow:auto;touch-action:pan-y;background:#493525;padding:6px;border:1px solid #b18d55;border-radius:5px;z-index:8}\n.g-ticket-to-ride .bm-choice{display:flex;align-items:center;gap:5px;text-align:left;min-height:35px}\n.g-ticket-to-ride .bm-choice small{margin-left:auto}\n.g-ticket-to-ride .bm-swatch{width:12px;height:12px;flex-shrink:0;border:1px solid #eee;border-radius:3px}\n.g-ticket-to-ride .ttr-market-panel{grid-column:3;grid-row:2/4;display:flex;flex-direction:column;gap:4px;min-height:0;min-width:0;padding:5px 4px;background:linear-gradient(145deg,#5b3925,#452b1e);border:1px solid #a57645;border-radius:7px;box-shadow:inset 0 0 0 1px #e4b87825}\n.g-ticket-to-ride .market{display:grid;grid-template-columns:1fr;grid-template-rows:repeat(6,minmax(0,1fr));min-height:0;flex:1;gap:3px;justify-items:center;align-items:center;container-type:size;overflow:hidden}\n.g-ticket-to-ride .market:has(>#deck:only-child){grid-template-rows:1fr}\n.g-ticket-to-ride .card,.g-ticket-to-ride #deck{display:block;position:relative;aspect-ratio:7/5;padding:0;min-width:0;min-height:0;max-width:none;border:1px solid #c6a16b;border-radius:4px;background:var(--c,#264968);color:#fff;isolation:isolate;overflow:hidden;box-shadow:0 2px 3px #0005}\n.g-ticket-to-ride .market .card,.g-ticket-to-ride .market #deck{width:min(100cqw,calc((100cqh - 15px)*7/30));height:auto;max-height:100%;justify-self:center;align-self:center}\n.g-ticket-to-ride .market:has(>#deck:only-child) #deck{width:min(100cqw,calc(100cqh*1.4))}\n.g-ticket-to-ride .card.has-art img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none;z-index:1}\n.g-ticket-to-ride .card.has-art{border:0;background:transparent}.g-ticket-to-ride .card.has-art img{object-fit:contain}.g-ticket-to-ride .card.has-art:after{content:none}\n.g-ticket-to-ride .card-label{position:absolute;inset:0;display:grid;place-items:center;color:#222;background:#f8e8c166;font-weight:800}\n.g-ticket-to-ride .card.has-art .card-label{display:none}\n.g-ticket-to-ride .card strong{position:absolute;right:3%;bottom:4%;z-index:3;background:#fff3da;color:#34281a;border:1px solid #b69964;border-radius:50%;min-width:1.5em;text-align:center;padding:2px 4px;font:900 clamp(11px,2.4dvh,21px)/1.15 system-ui}\n.g-ticket-to-ride #deck{background:var(--ttr-deck) center/100% 100% no-repeat,#24456a;display:flex;align-items:flex-end;justify-content:center;font-size:11px;font-weight:800}\n.g-ticket-to-ride .deck-count{background:#12233bbb;padding:2px 4px;border-radius:3px}\n.g-ticket-to-ride #drawtickets{width:100%;flex:0 0 auto;min-height:29px;font-size:clamp(10px,1.4vw,14px);padding:5px 2px}\n.g-ticket-to-ride .ttr-dock{grid-column:1/3;grid-row:3;display:flex;min-height:0;min-width:0;background:transparent;border:0;border-radius:0;padding:0}\n.g-ticket-to-ride .ttr-ticket-tray{grid-column:1;grid-row:2;min-width:0;min-height:0;display:flex;flex-direction:column;gap:4px;padding:5px 4px;background:linear-gradient(145deg,#5b3925,#452b1e);border:1px solid #a57645;border-radius:7px;box-shadow:inset 0 0 0 1px #e4b87825}\n.g-ticket-to-ride .tabs{display:flex;gap:3px;min-height:0}\n.g-ticket-to-ride .tabs button{padding:2px 4px;font-size:10px;white-space:nowrap}\n.g-ticket-to-ride #ticketPane{flex:1;min-height:0;overflow:hidden}\n.g-ticket-to-ride #tickets{display:grid;grid-template-columns:minmax(0,1fr);align-content:start;align-items:start;height:100%;min-width:0;gap:5px;overflow:auto;scrollbar-width:thin;padding:2px}\n.g-ticket-to-ride .ticket{background:var(--ttr-ticket) center/100% 100% no-repeat,#f2e1b9!important;border:1px solid #b3935e;border-radius:4px;color:#372b1b!important;text-align:left;padding:5px;box-shadow:none}\n.g-ticket-to-ride .ttr-ticket-card{width:100%;min-height:52px;aspect-ratio:8/5;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:1fr auto;gap:2px;align-items:center;font-size:clamp(9px,1.15vw,15px);font-weight:750;overflow:hidden}\n.g-ticket-to-ride .ttr-endpoints{min-width:0;display:flex;flex-direction:column;gap:1px}\n.g-ticket-to-ride .ttr-endpoints span{white-space:normal;overflow-wrap:anywhere;line-height:1.1}\n.g-ticket-to-ride .ttr-ticket-points{font-size:1.65em;color:#684b2e;font-weight:900}\n.g-ticket-to-ride .ttr-progress{grid-column:1/-1;font-size:.85em;background:#ccba8b;padding:2px 3px;border-radius:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.g-ticket-to-ride .ticket.done .ttr-progress{background:#48764e;color:white}\n.g-ticket-to-ride .ticket.picked{outline:2px solid #f6bf50;outline-offset:-2px}\n.g-ticket-to-ride .ttr-hand-panel{flex:1;min-width:0;min-height:0;display:flex;align-items:stretch;container-type:size;background:transparent}\n.g-ticket-to-ride .hand{display:flex;align-items:center;justify-content:safe center;gap:clamp(4px,1vw,11px);padding:12px 9px 4px;width:100%;min-width:0;overflow-x:auto;overflow-y:hidden;scrollbar-width:thin}\n.g-ticket-to-ride .ttr-stack{position:relative;flex:0 0 clamp(39px,calc((100cqw - 12px - var(--groups)*7px)/max(1,var(--groups))),calc((100cqh - 20px)*1.4));aspect-ratio:7/5;isolation:isolate}\n.g-ticket-to-ride .ttr-stack:before,.g-ticket-to-ride .ttr-stack:after{content:'';position:absolute;inset:0;background:var(--stack-color);border:1px solid #e6c68a;border-radius:4px;z-index:-1;display:none}\n.g-ticket-to-ride .ttr-stack[data-layers=\"2\"]:before,.g-ticket-to-ride .ttr-stack[data-layers=\"3\"]:before,.g-ticket-to-ride .ttr-stack[data-layers=\"4\"]:before{display:block;transform:translate(3px,-4px)}\n.g-ticket-to-ride .ttr-stack[data-layers=\"3\"]:after,.g-ticket-to-ride .ttr-stack[data-layers=\"4\"]:after{display:block;transform:translate(6px,-8px);z-index:-2}\n.g-ticket-to-ride .ttr-stack[data-layers=\"4\"]{filter:drop-shadow(2px -3px 0 #c9a96f)}\n.g-ticket-to-ride .ttr-stack .card{width:100%;height:100%}\n.g-ticket-to-ride .hand .card:disabled{opacity:1}\n.g-ticket-to-ride .hand .card:not(:disabled){touch-action:none;cursor:grab}\n.g-ticket-to-ride .ttr-hand-empty{color:#dccfb9;font-size:11px;align-self:center}\n.g-ticket-to-ride .muted{color:var(--muted);font-size:11px}\n.g-ticket-to-ride .ttr-icon{width:18px;height:18px;object-fit:contain;vertical-align:middle}\n.g-ticket-to-ride dialog{position:fixed;margin:auto;width:min(92vw,520px);max-height:90dvh;overflow:auto;padding:12px;border:1px solid #c49e64;border-radius:8px;color:#fff0d5;background:#493525;box-shadow:0 8px 45px #0009;font:13px/1.35 system-ui}\n.g-ticket-to-ride dialog::backdrop{background:#18151280}\n.g-ticket-to-ride dialog h2{font:800 17px/1.2 system-ui;color:#f4d49c;margin:0 0 8px}\n.g-ticket-to-ride .dialogtop{display:flex;align-items:center;justify-content:space-between;gap:8px}\n.g-ticket-to-ride dialog button{min-height:34px;margin:3px}\n.g-ticket-to-ride dialog .ticket{display:flex;width:100%;margin:5px 0;gap:5px;align-items:center}\n.g-ticket-to-ride dialog .ttr-ticket-card{display:grid;min-height:66px}\n.g-ticket-to-ride #log{white-space:normal;line-height:1.4}\n.g-ticket-to-ride #log div{padding:4px;border-bottom:1px solid #987d5555}\n.g-ticket-to-ride #result{white-space:pre-line;line-height:1.5}\n.g-ticket-to-ride #stationcity{width:100%}\n.g-ticket-to-ride .ttr-rotate-hint{display:none}\n@media(orientation:portrait){\n .g-ticket-to-ride .layout{grid-template-columns:minmax(0,1fr);grid-template-rows:clamp(42px,8dvh,60px) minmax(0,1fr) clamp(60px,12dvh,90px) clamp(65px,13dvh,100px) clamp(72px,15dvh,110px)}\n .g-ticket-to-ride .ttr-top{grid-row:1}\n .g-ticket-to-ride .mapwrap{grid-column:1;grid-row:2}\n .g-ticket-to-ride .ttr-market-panel{grid-column:1;grid-row:3;flex-direction:row}\n .g-ticket-to-ride .market{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-rows:1fr}\n .g-ticket-to-ride .market:has(>#deck:only-child){grid-template-columns:1fr}\n .g-ticket-to-ride .market .card,.g-ticket-to-ride .market #deck{width:min(calc((100cqw - 15px)/6),calc(100cqh*1.4))}\n .g-ticket-to-ride #drawtickets{width:58px;min-width:58px}\n .g-ticket-to-ride .ttr-ticket-tray{grid-column:1;grid-row:4;padding:0}.g-ticket-to-ride #tickets{display:flex;overflow-x:auto;overflow-y:hidden}.g-ticket-to-ride #tickets .ticket{flex:0 0 115px;height:100%;aspect-ratio:auto;min-height:0}.g-ticket-to-ride .ttr-dock{grid-column:1;grid-row:5}\n .g-ticket-to-ride .ttr-top{gap:2px;padding-right:38px}\n .g-ticket-to-ride .ttr-map-tools{flex-basis:50px}\n .g-ticket-to-ride .ttr-avatar{display:none}\n .g-ticket-to-ride .ttr-stats{flex-wrap:wrap;gap:2px}\n .g-ticket-to-ride .player{padding:2px;font-size:9px}\n .g-ticket-to-ride .status{flex-basis:42px;font-size:9px}\n .g-ticket-to-ride .ttr-rotate-hint{display:block}\n}\n\n.g-ticket-to-ride .bm-main .ttr-rail-built>g>image{filter:drop-shadow(0 1.6px 1px #26180dbb)}\n.g-ticket-to-ride .bm-main .ttr-rail-preview>g>rect{stroke:#fff3a0;stroke-width:2.5;fill-opacity:1}\n.g-ticket-to-ride .bm-main .ttr-rail-preview>path:first-child{opacity:.7!important;stroke:#ffdc67;stroke-width:6}\n.g-ticket-to-ride .bm-main .ttr-rail-muted{opacity:.28}\n.g-ticket-to-ride .bm-main .ttr-rail-suggested>path:first-child{opacity:.75!important;stroke:#ffe593;stroke-width:5}\n.g-ticket-to-ride #hand .card[aria-pressed=true]{outline:2px solid #ffe09a;outline-offset:-2px;box-shadow:0 0 6px #ffc86c}\n.g-ticket-to-ride #hand .card{border-radius:5px}\n.g-ticket-to-ride .ttr-pay-info{padding:6px;margin:6px 0;background:#36291e;border-radius:4px;line-height:1.5}\n.g-ticket-to-ride .ttr-route-owner{font-weight:800;margin:5px 0}\n\n.g-ticket-to-ride .ttr-brand{font:900 clamp(10px,1.55vw,22px)/1 Georgia,serif;color:#f2ce8a;letter-spacing:-.025em;white-space:nowrap;text-shadow:0 2px #2a160d}\n.g-ticket-to-ride .ttr-map-tools summary small{font-size:clamp(9px,1.05vw,13px);font-weight:700}\n.g-ticket-to-ride .ttr-actions{flex:0 1 clamp(130px,29vw,355px);min-width:0;display:flex;flex-direction:column;justify-content:center;gap:2px;background:#2d180e44;border-radius:5px;padding:2px 4px}\n.g-ticket-to-ride .ttr-action-row{display:flex;gap:4px;min-height:0;flex:1}\n.g-ticket-to-ride .ttr-action-row button,.g-ticket-to-ride #drawtickets{min-width:0;border:1px solid #e7bd7b;color:#432512;background:var(--ttr-action-normal,linear-gradient(#fff0c9,#d5b27b)) center/100% 100% no-repeat,#e7c38d;font-weight:900;font-size:clamp(9px,1.22vw,16px);padding:2px 4px;box-shadow:0 1px 3px #1d0d08aa}\n.g-ticket-to-ride .ttr-action-row button{flex:1}\n.g-ticket-to-ride #drawtickets,.g-ticket-to-ride #actionDraw,.g-ticket-to-ride .ttr-action-row button[aria-pressed=true]{background:var(--ttr-action-accent,linear-gradient(#ffde86,#c88933)) center/100% 100% no-repeat,#e8af55}\n.g-ticket-to-ride .ttr-action-row button:disabled{opacity:.42}\n.g-ticket-to-ride .ttr-action-row button[aria-pressed=true]{outline:2px solid #fff4b6;outline-offset:-2px}\n.g-ticket-to-ride .ttr-actions .status{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;display:block;text-align:center;font-weight:700;color:#f6dfb6}\n.g-ticket-to-ride .ttr-actions .status:has(button){overflow:auto}\n.g-ticket-to-ride .ttr-ticket-heading{text-align:center;font-weight:900;font-size:clamp(10px,1.2vw,16px);padding:5px 0;border:1px solid #ae8050;border-radius:4px;background:#3d2117;color:#fbe5bc}\n.g-ticket-to-ride .ttr-ticket-tray .tabs button:first-child{flex:1;white-space:normal;line-height:1.1}\n.g-ticket-to-ride .ttr-ticket-tray .tabs button{background:linear-gradient(#926537,#654225);font-weight:800;border-color:#c99a5c}\n.g-ticket-to-ride .ttr-ticket-card{padding:8px 7px 5px;box-shadow:0 1px 3px #190c08aa}\n.g-ticket-to-ride .ttr-ticket-card .ttr-progress{font-weight:700;background:#cbbb94;color:#44351e}\n.g-ticket-to-ride .ttr-ticket-card.done .ttr-progress{background:#48764e;color:#fff}\n.g-ticket-to-ride .ttr-hud-icon{width:1.05em;height:1.05em;object-fit:contain;vertical-align:-.12em;margin-right:2px}\n.g-ticket-to-ride .ttr-stats>span{display:inline-flex;align-items:center;gap:1px}\n.g-ticket-to-ride[data-action-mode=\"draw\"] .market .card:not(:disabled),.g-ticket-to-ride[data-action-mode=\"draw\"] #deck:not(:disabled){outline:1px solid #ffdc7f;outline-offset:-1px;box-shadow:0 0 5px #e7ac42}\n.g-ticket-to-ride .bm-main .ttr-rail-built{filter:drop-shadow(0 1px .8px #160f0b77)}\n.g-ticket-to-ride .bm-main .ttr-rail-action>g>rect{stroke:#fff3a0;stroke-width:2.15;fill-opacity:1}\n.g-ticket-to-ride .bm-main .ttr-rail-action>path:first-child{opacity:.55!important;stroke:#ffdc67;stroke-width:5}\n.g-ticket-to-ride .bm-main .ttr-rail-muted:not(.ttr-rail-suggested){opacity:.36}\n.g-ticket-to-ride .bm-main .ttr-rail-empty>path:nth-child(2){opacity:.2}\n.g-ticket-to-ride .ttr-hand-panel .hand{gap:clamp(5px,1.3vw,16px)}\n.g-ticket-to-ride .ttr-stack{flex-basis:clamp(39px,calc((100cqw - 20px - var(--groups)*12px)/max(1,var(--groups))),calc((100cqh - 20px)*1.4))}\n.g-ticket-to-ride .ttr-stack .card strong{min-width:1.4em}\n@media(orientation:landscape) and (max-height:370px){.g-ticket-to-ride .ttr-ticket-heading{padding:2px 0}.g-ticket-to-ride .ttr-ticket-card{min-height:44px;padding:4px 5px}.g-ticket-to-ride .ttr-ticket-tray .tabs button{font-size:9px;padding:2px}.g-ticket-to-ride .ttr-actions{padding:1px 2px}}\n@media(orientation:portrait){.g-ticket-to-ride .ttr-actions{flex:0 0 56px;background:none;padding:0}.g-ticket-to-ride .ttr-action-row{display:none}.g-ticket-to-ride .ttr-actions .status{white-space:normal;font-size:9px}.g-ticket-to-ride .ttr-brand{font-size:9px;white-space:normal}.g-ticket-to-ride .ttr-ticket-heading{display:none}.g-ticket-to-ride .ttr-ticket-tray{border:0;background:none;box-shadow:none}.g-ticket-to-ride .ttr-ticket-tray .tabs{display:flex;flex:0 0 auto}.g-ticket-to-ride .ttr-ticket-tray .tabs button{padding:1px 3px;font-size:9px}.g-ticket-to-ride #tickets .ticket{padding:4px}.g-ticket-to-ride .ttr-map-tools{flex-basis:52px}}\n\n@media(orientation:landscape){.g-ticket-to-ride #ticketPane{container-type:size}.g-ticket-to-ride #tickets .ttr-ticket-card{max-height:max(46px,calc((100cqh - 14px)/3));min-height:46px;aspect-ratio:8/5}.g-ticket-to-ride .ttr-endpoints{font-weight:800}.g-ticket-to-ride .ttr-ticket-card .ttr-progress{line-height:1.1}.g-ticket-to-ride .ttr-ticket-tray .tabs{flex:0 0 auto}}\n\n.g-ticket-to-ride.has-table-art{background:var(--ttr-bg) center/cover no-repeat!important}\n.g-ticket-to-ride .ttr-brand img{display:block;width:100%;height:auto;max-height:32px;object-fit:contain;object-position:left center}\n.g-ticket-to-ride .bm-main circle[r=\"5.5\"]{r:5.5px;fill:#e8c17b;stroke:#795025;stroke-width:1.5px;filter:drop-shadow(0 1px 1px #39251488)}\n.g-ticket-to-ride .bm-main .ttr-rail-empty>g>rect{stroke-width:1.55;filter:drop-shadow(0 .8px .5px #37281966)}\n.g-ticket-to-ride .ttr-ticket-points{font-size:1.85em}\n.g-ticket-to-ride .ttr-progress{font-weight:800}\n@media(orientation:landscape){.g-ticket-to-ride .layout{--bottom:clamp(74px,22dvh,155px)}.g-ticket-to-ride .hand{padding:10px 6px 2px}.g-ticket-to-ride .ttr-stack{flex-basis:clamp(39px,calc((100cqw - 20px - var(--groups)*12px)/max(1,var(--groups))),calc((100cqh - 13px)*1.4))}.g-ticket-to-ride .ttr-avatar{flex-basis:clamp(26px,4.5vw,48px);width:clamp(26px,4.5vw,48px)}}\n\n/* TTR occupied routes are pieces, not recolored printed slots. */\n.g-ticket-to-ride .bm-main .ttr-rail-empty>g>rect{fill:var(--rail);fill-opacity:.35;stroke:var(--rail-edge,#514634);stroke-width:1.25;filter:none}\n.g-ticket-to-ride .bm-main .ttr-rail-empty>g>.ttr-slot-edge{fill:none;stroke:var(--rail);stroke-width:1.2;stroke-opacity:1}\n.g-ticket-to-ride .bm-main .ttr-rail-empty>g>.ttr-slot-inset{fill:#fff8df;fill-opacity:.24;stroke:none;filter:none}\n.g-ticket-to-ride .bm-main .ttr-rail-built>path:nth-child(2){stroke:#342718;stroke-width:2.4;opacity:.8}\n.g-ticket-to-ride .bm-main .ttr-rail-built>g>rect{display:none}\n.g-ticket-to-ride .bm-main .ttr-rail-built>g>image{display:none}\n.g-ticket-to-ride .bm-main .ttr-rail-built>g>.ttr-occupied-piece{filter:drop-shadow(0 1.3px .7px #231407bb)}\n.g-ticket-to-ride .bm-main .ttr-rail-built>g>.ttr-occupied-piece>image{filter:none}\n.g-ticket-to-ride .bm-main .ttr-rail-action>g>rect:not(.ttr-slot-inset),.g-ticket-to-ride .bm-main .ttr-rail-preview>g>rect:not(.ttr-slot-inset){stroke:#fff3a0;stroke-width:2.1;fill-opacity:.8}\n\n.g-ticket-to-ride .ttr-stack:before,.g-ticket-to-ride .ttr-stack:after{background:var(--stack-face,linear-gradient(#f5e7bf,#d0ae77)) center/100% 100% no-repeat;border:1px solid #dac08a;box-shadow:0 1px 2px #24160c55}\n.g-ticket-to-ride .card:not(.has-art){background:linear-gradient(145deg,#f5e6c5,color-mix(in srgb,var(--c) 37%,#f8f0db));border:3px double #aa844b}\n\n/* Real card layers: the rear faces are actual images, not empty pseudo-element panels. */\n.g-ticket-to-ride .ttr-stack::before,.g-ticket-to-ride .ttr-stack::after{display:none!important;content:none!important}\n.g-ticket-to-ride .ttr-stack[data-layers=\"4\"]{filter:none}\n.g-ticket-to-ride .ttr-stack .ttr-stack-rear{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;border-radius:5px;pointer-events:none;user-select:none;box-shadow:0 1px 2px #27190da0;transform:translate(var(--rear-x),var(--rear-y));z-index:var(--rear-z)}\n.g-ticket-to-ride .ttr-stack .ttr-stack-rear.fallback{background:linear-gradient(145deg,#f5e6c5,var(--stack-color));border:3px double #c4a26a}\n.g-ticket-to-ride .ttr-stack .card{position:relative;z-index:4}\n.g-ticket-to-ride .hand{padding-top:12px;padding-right:16px}\n.g-ticket-to-ride .ttr-hand-panel .hand{gap:clamp(9px,1.7vw,20px)}\n/* Claimed links have a continuous dark casing and owner-coloured centre, even at overview zoom. */\n.g-ticket-to-ride .bm-main .ttr-rail-built>path:nth-child(2){stroke:#211a15;stroke-width:7px;opacity:1;filter:drop-shadow(0 0 1px #fff3c8)}\n.g-ticket-to-ride .bm-main .ttr-rail-built>.ttr-owned-center{fill:none;stroke:var(--rail);stroke-width:3.4px;stroke-linecap:round;stroke-linejoin:round;opacity:1;pointer-events:none}\n.g-ticket-to-ride .bm-main .ttr-rail-built>g>.ttr-occupied-piece{filter:drop-shadow(0 1.1px .65px #150d08dd)}\n.g-ticket-to-ride .bm-main .ttr-rail-built .ttr-piece-outline{stroke:#211711;stroke-width:2.1px;vector-effect:non-scaling-stroke}\n.g-ticket-to-ride .bm-main .ttr-rail-built .ttr-piece-rim{fill:none;stroke:#fff2cb;stroke-width:.85px;vector-effect:non-scaling-stroke}\n\n.g-ticket-to-ride #actionStation{background:var(--ttr-action-normal,linear-gradient(#fff0c9,#d5b27b)) center/100% 100% no-repeat,#e7c38d;flex:.75}\n.g-ticket-to-ride .ttr-eu-legend{position:absolute;bottom:3px;right:3px;z-index:2;display:flex;gap:5px;background:#f8edceeb;color:#47331f;padding:3px 5px;border:1px solid #ab8858;border-radius:4px;font-size:10px;pointer-events:none}\n.g-ticket-to-ride[data-edition=\"europe-2005\"] .ttr-stats{gap:3px;flex-wrap:wrap;font-size:clamp(8px,1vw,12px)}\n.g-ticket-to-ride .ttr-station-stat{color:#fff3c6;font-weight:800}\n.g-ticket-to-ride .ttr-eu-ticket-tag{font-size:.75em;color:#795321;line-height:1.1;font-weight:900}\n.g-ticket-to-ride .ttr-ticket-card.station-assist .ttr-progress{background:#426d91;color:#fff}\n.g-ticket-to-ride .ttr-eu-panel{display:grid;gap:8px;padding:8px 0}\n.g-ticket-to-ride .ttr-eu-panel h3{margin:0;font-size:15px;color:#ffdf9f}\n.g-ticket-to-ride .ttr-eu-panel p{margin:2px 0}\n.g-ticket-to-ride .ttr-eu-pay{display:grid;grid-template-columns:repeat(auto-fit,minmax(116px,1fr));gap:4px}\n.g-ticket-to-ride .ttr-eu-pay button{margin:0;text-align:left;min-height:38px;font-weight:750}\n.g-ticket-to-ride .ttr-eu-cards{display:flex;gap:6px;justify-content:center;flex-wrap:wrap}\n.g-ticket-to-ride .ttr-eu-reveal{position:relative;flex:0 1 100px;min-width:56px}\n.g-ticket-to-ride .ttr-eu-reveal .card{width:100%;opacity:1!important}\n.g-ticket-to-ride .ttr-eu-reveal b{display:block;text-align:center;font-size:11px;margin:3px 0;color:#dec8a2}\n.g-ticket-to-ride .ttr-eu-reveal.match .card{outline:2px solid #ffcf5b}\n.g-ticket-to-ride .ttr-eu-reveal.match b{color:#ffcf5b}\n.g-ticket-to-ride .ttr-eu-total{display:grid;gap:6px;margin:7px 0}\n.g-ticket-to-ride .ttr-eu-total article{border:1px solid #b58d57;border-radius:5px;padding:7px;background:#35271c}\n.g-ticket-to-ride .ttr-eu-total summary{cursor:pointer;font-weight:800;color:#f6d693}\n.g-ticket-to-ride .ttr-eu-total .scoreline{display:flex;justify-content:space-between;gap:6px;padding:3px 0}\n.g-ticket-to-ride .ttr-eu-total .loss{color:#ffaba0}\n.g-ticket-to-ride .ttr-eu-total .gain{color:#bfe6ac}\n.g-ticket-to-ride .ttr-eu-total .total{border-top:1px solid #b58d57;font-weight:900;font-size:15px;padding-top:5px}\n.g-ticket-to-ride .bm-main .ttr-eu-tunnel-marker{fill:none;stroke:#342c26;stroke-width:1.4;pointer-events:none}\n.g-ticket-to-ride .bm-main .ttr-eu-ferry-marker{fill:#fff6c6;stroke:#3d2b1e;stroke-width:.7;pointer-events:none}\n@media(orientation:portrait){.g-ticket-to-ride[data-edition=\"europe-2005\"] .ttr-action-row{display:flex;flex:0 0 auto}.g-ticket-to-ride[data-edition=\"europe-2005\"] .ttr-action-row #actionDraw,.g-ticket-to-ride[data-edition=\"europe-2005\"] .ttr-action-row #actionBuild{display:none}.g-ticket-to-ride[data-edition=\"europe-2005\"] #actionStation{font-size:9px;padding:2px;min-height:21px}}\n\n/* HUD: bounded rows for all player counts, including Europe's fourth stat. */\n.g-ticket-to-ride .players{min-height:0;min-width:0}\n.g-ticket-to-ride .players .player{min-height:0;align-items:center;box-sizing:border-box;gap:4px}\n.g-ticket-to-ride .players .player .ttr-pinfo{display:flex;flex-direction:column;justify-content:center;min-width:0;min-height:0;max-height:100%;gap:2px;overflow:hidden}\n.g-ticket-to-ride .players .player .ttr-pinfo>b{flex:0 0 auto;line-height:1.1;min-width:0;max-width:100%;text-overflow:ellipsis}\n.g-ticket-to-ride .players .ttr-stats{min-width:0;min-height:0;flex-wrap:nowrap;align-items:center;gap:3px;font-size:clamp(9px,1vw,13px);line-height:1.15;overflow:hidden}\n.g-ticket-to-ride .players .ttr-stats>span{min-width:0;white-space:nowrap;display:flex;align-items:center;gap:1px;line-height:1.15}\n.g-ticket-to-ride .players .ttr-stats img{width:1em;height:1em;flex:0 0 1em;object-fit:contain;margin:0;vertical-align:middle}\n.g-ticket-to-ride .players .ttr-avatar{flex-shrink:0;max-height:100%;min-height:0;align-self:center;overflow:hidden}\n.g-ticket-to-ride .players .ttr-avatar>*{max-width:100%!important;max-height:100%!important;object-fit:contain}\n.g-ticket-to-ride[data-edition=\"europe-2005\"] .players .ttr-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 4px}\n.g-ticket-to-ride[data-player-count=\"4\"] .players .ttr-stats,.g-ticket-to-ride[data-player-count=\"5\"] .players .ttr-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px 3px}\n.g-ticket-to-ride[data-player-count=\"4\"] .players .player,.g-ticket-to-ride[data-player-count=\"5\"] .players .player{font-size:clamp(9px,1.12vw,13px);padding:2px 3px;gap:3px}\n.g-ticket-to-ride[data-player-count=\"4\"] .players .ttr-avatar,.g-ticket-to-ride[data-player-count=\"5\"] .players .ttr-avatar{width:clamp(18px,3.1vw,36px);flex-basis:clamp(18px,3.1vw,36px)}\n@media(orientation:landscape){\n.g-ticket-to-ride[data-player-count=\"4\"] .layout,.g-ticket-to-ride[data-player-count=\"5\"] .layout,.g-ticket-to-ride[data-edition=\"europe-2005\"] .layout{--top:clamp(51px,12.5dvh,76px)}\n.g-ticket-to-ride[data-player-count=\"4\"] .ttr-map-tools,.g-ticket-to-ride[data-player-count=\"5\"] .ttr-map-tools{flex-basis:clamp(70px,12vw,165px)}\n.g-ticket-to-ride[data-player-count=\"4\"] .ttr-actions,.g-ticket-to-ride[data-player-count=\"5\"] .ttr-actions{flex-basis:clamp(132px,26vw,355px)}\n}\n@media(orientation:portrait){\n.g-ticket-to-ride .players .ttr-avatar{display:none}\n.g-ticket-to-ride .players .player{padding:2px;font-size:9px;gap:1px}\n.g-ticket-to-ride .players .ttr-stats{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:1px;font-size:8px}\n.g-ticket-to-ride .players .ttr-pinfo{gap:1px}\n.g-ticket-to-ride[data-player-count=\"4\"] .layout,.g-ticket-to-ride[data-player-count=\"5\"] .layout,.g-ticket-to-ride[data-edition=\"europe-2005\"] .layout{grid-template-rows:clamp(49px,9dvh,66px) minmax(0,1fr) clamp(60px,12dvh,90px) clamp(65px,13dvh,100px) clamp(72px,15dvh,110px)}\n}\n\n/* Nordic: independent portrait-first winter table; all selectors edition scoped. */\n.g-ticket-to-ride[data-edition=\"nordic-2007\"]{--ink:#f2f6fc;--muted:#c9dce9;--gold:#d4e9f7;background:var(--n-bg,linear-gradient(#123c61,#08243f)) center/cover no-repeat!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .layout{grid-template-columns:minmax(0,1fr);grid-template-rows:clamp(32px,5.7dvh,54px) clamp(32px,5.5dvh,48px) minmax(0,1fr) clamp(58px,10dvh,94px) clamp(56px,9dvh,85px) clamp(70px,12dvh,112px) clamp(41px,6.6dvh,62px);gap:3px;padding:4px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top{grid-area:1/1;display:flex;padding-right:40px;align-items:center}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-map-tools{flex:1;min-width:0;height:100%;max-width:none}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-map-tools summary{align-items:flex-start;justify-content:center;height:100%;padding:0 3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-brand{display:block;width:min(100%,245px);font-size:15px;color:#eaf6ff}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-brand img{width:100%;max-height:clamp(30px,5.4dvh,52px);object-fit:contain;object-position:left center}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-map-tools summary small{color:#cde5f5;font-size:9px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{grid-area:2/1;display:flex;gap:4px;min-height:0;min-width:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player{max-width:none;padding:2px 4px;gap:3px;font-size:clamp(9px,2.8vw,13px);border-color:#b7d2e4;background:linear-gradient(110deg,var(--p),color-mix(in srgb,var(--p) 65%,#12283c))!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player .ttr-pinfo{gap:1px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-avatar{display:flex;flex-basis:clamp(18px,7vw,32px);width:clamp(18px,7vw,32px);max-height:100%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-stats{display:flex;flex-wrap:nowrap;font-size:clamp(8px,2.4vw,11px);gap:3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap{grid-area:3/1;background:#315d7c;border:1px solid #b9d2e4;box-shadow:none;border-radius:7px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .bm-main circle[r=\"5.5\"]{fill:#e7edf3;stroke:#35576f;stroke-width:1.4px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .bm-main > g:last-child text{stroke:#f3f8ff;stroke-width:2px;fill:#122c40}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-market-panel{grid-area:4/1;flex-direction:row;gap:4px;padding:4px;border:1px solid #9fbcd3;background:#173d5b;border-radius:6px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-rows:minmax(0,1fr);gap:3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market #deck{order:-1}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .card,.g-ticket-to-ride[data-edition=\"nordic-2007\"] #deck,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-stack{aspect-ratio:5/7}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market .card,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market #deck{width:min(100%,calc(100cqh * 5 / 7));height:auto;max-height:100%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #deck{background:var(--n-deck,linear-gradient(#315f80,#17354e)) center/100% 100% no-repeat,#234862}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .deck-count{font-size:clamp(8px,2vw,11px);padding:1px 2px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #drawtickets{width:clamp(44px,15vw,68px);min-width:0;font-size:10px;line-height:1.2}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-tray{grid-area:5/1;display:flex;flex-direction:column;padding:2px 3px;background:#173d5b;border:1px solid #9fbcd3;gap:2px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-heading{display:none}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #ticketPane{flex:1}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #tickets{display:flex;overflow-x:auto;overflow-y:hidden;height:100%;gap:4px;padding:2px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #tickets .ticket{flex:0 0 clamp(118px,46%,215px);min-height:0;height:100%;aspect-ratio:auto;font-size:clamp(9px,2.7vw,13px);padding:4px 6px;background:#f3e9ce!important;border-color:#b9ccd9}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-points{font-size:1.5em}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-progress{font-size:9px;padding:1px 3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-tray .tabs{display:none}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-dock{grid-area:6/1;display:flex;min-height:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .hand{gap:8px;padding:8px 9px 3px;justify-content:safe center;touch-action:pan-x}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-stack{flex:0 0 clamp(38px,calc((100cqw - 18px - var(--groups)*8px)/max(1,var(--groups))),calc((100cqh - 12px)*5/7));}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .card strong{font-size:clamp(10px,2.3vw,14px);top:3%;left:3%;bottom:auto;right:auto;background:#e9f3fc;border-color:#9db4c6;padding:1px 3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-actions{grid-area:7/1;display:flex;flex-direction:column;gap:2px;background:#123450;padding:2px 3px;border-radius:6px;min-height:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-actions .status{font-size:clamp(9px,2.6vw,12px);flex:0 0 auto;color:#e8f3fb;white-space:nowrap;line-height:1.15}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-action-row{display:flex;flex:1;min-height:0;gap:3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-action-row button{flex:1;min-width:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] button,.g-ticket-to-ride[data-edition=\"nordic-2007\"] select{background:#244e6b;color:#f1f7fd;border-color:#a5c4d9}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-action-row button,.g-ticket-to-ride[data-edition=\"nordic-2007\"] #drawtickets,.g-ticket-to-ride[data-edition=\"nordic-2007\"] dialog button{background:var(--n-normal,linear-gradient(#477a9b,#1c3b57)) center/100% 100% no-repeat,#244e6b;color:#f6f7f4;border:1px solid #a5c4d9;font-size:clamp(9px,2.7vw,13px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #actionDraw,.g-ticket-to-ride[data-edition=\"nordic-2007\"] dialog [data-ui-role=\"button-primary\"]{background:var(--n-accent,linear-gradient(#f5ce79,#ba7725)) center/100% 100% no-repeat,#c78c3b;color:#3d2914}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] button.nordic-fixed{background:var(--n-fixed) center/100% 100% no-repeat!important;font-size:0!important;color:transparent!important;border:0!important;box-shadow:none;padding:0!important;min-height:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #drawtickets.nordic-fixed{background-size:contain!important;background-color:#244e6b!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] dialog button.nordic-fixed{width:min(100%,190px);height:44px;margin:4px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] button.nordic-fixed:disabled{opacity:.45}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-market-panel,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-tray,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-actions,.g-ticket-to-ride[data-edition=\"nordic-2007\"] dialog,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-tools-body{border:7px solid transparent;border-image:var(--n-panel,none) 20% fill stretch;background-color:#173d5b}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] dialog,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-tools-body,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .bm-choices{color:#eef7ff;background-color:#12344e;border-color:#aac4d8}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] dialog h2,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-eu-panel h3{color:#e9f3ff}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-pay-info{background:#204966}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-eu-reveal{flex-basis:70px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-eu-total article{background:#173d5b;border-color:#a6c3d6}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-eu-total summary{color:#e4f0fa}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .nordic-rules{font-size:11px;line-height:1.45;color:#e6f1fb;padding:5px 0}\n@media(orientation:landscape){\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .layout{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:38px 40px minmax(0,1fr) minmax(0,1fr) minmax(0,1fr) 48px;max-width:960px;margin:auto}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top{grid-area:1/1/2/3}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{grid-area:2/2}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap{grid-area:2/1/7/2}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-market-panel{grid-area:3/2}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-tray{grid-area:4/2}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-dock{grid-area:5/2}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-actions{grid-area:6/2}\n}\n\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-action-row #drawtickets{flex:1;width:auto;min-width:0;min-height:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-action-row button.nordic-fixed{background-size:contain!important;background-color:transparent!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-market-panel,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-tray,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-actions{border-width:4px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-stats>span{flex-shrink:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-stats{gap:2px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-actions .status{max-height:22px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market .card.has-art:disabled,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market #deck:disabled{opacity:.76}\n\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap{background:transparent!important;border:0!important;border-radius:0;box-shadow:none!important;padding:0;overflow:hidden}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap .board,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap .bm-stage,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap .bm-main{background:transparent!important;border:0!important;box-shadow:none!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .nordic-paper{filter:drop-shadow(0 3px 5px #25150899)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .nordic-paper image{filter:sepia(.14) saturate(.91)}\n\n\n";root.innerHTML="<div class=\"ttr-choose\"><h2>시리즈 선택</h2><div class=\"settings\"><select id=\"edition\" aria-label=\"시리즈\"></select><button class=\"primary\" id=\"start\">여행 시작</button></div><p>아카이브에서 정한 인원에 맞는 판본만 선택할 수 있어.</p></div><div class=\"ttr-map-name\" hidden></div><main class=\"layout\" hidden><header class=\"ttr-top\"><details class=\"ttr-map-tools\"><summary><b class=\"ttr-brand\">TICKET TO RIDE</b><small id=\"ttrEditionTitle\">미국 · 2004</small></summary><div class=\"ttr-tools-body\"><div class=\"mapbar\"><strong>철도 지도</strong><button id=\"stationButton\" hidden>기차역</button><button id=\"minus\" aria-label=\"지도 축소\">−</button><span id=\"zoomlabel\">100%</span><button id=\"plus\" aria-label=\"지도 확대\">＋</button><button id=\"fit\">전체</button></div><div class=\"mapfoot\"><button id=\"mapfocus\">목적지 강조 없음</button></div></div></details><div id=\"players\" class=\"players\"></div><div class=\"ttr-actions\"><div id=\"status\" class=\"status\" role=\"status\"></div><div class=\"ttr-action-row\"><button id=\"actionDraw\" type=\"button\" aria-pressed=\"false\">카드 뽑기</button><button id=\"actionBuild\" type=\"button\" aria-pressed=\"false\">노선 건설</button><button id=\"actionStation\" type=\"button\" hidden>기차역</button></div></div></header><div class=\"ttr-ticket-tray\"><div class=\"ttr-ticket-heading\">목적지 티켓 <span id=\"ticketCount\"></span></div><div id=\"ticketPane\"><div id=\"tickets\"></div></div><div class=\"tabs\"><button id=\"tabTickets\">목적지 전체 보기</button><button id=\"tabLog\" aria-label=\"게임 기록\">기록</button></div></div><section class=\"mapwrap\"><div class=\"ttr-eu-legend\" hidden><span>▥ 터널</span><span>◆ 페리</span><span>역 기차역</span></div><div class=\"board\"><svg id=\"map\" viewBox=\"0 0 870 565\" aria-label=\"철도 지도\"></svg></div></section><section class=\"ttr-market-panel\"><b id=\"markettitle\" hidden>공개 카드 / 덱</b><div class=\"market\" id=\"market\"></div><button id=\"drawtickets\">목적지 뽑기</button></section><footer class=\"ttr-dock\"><div class=\"ttr-hand-panel\"><div id=\"hand\" class=\"hand\"></div></div></footer></main><dialog id=\"detailDialog\"><div class=\"dialogtop\"><h2 id=\"detailTitle\">목적지</h2><button id=\"detailClose\">닫기</button></div><div id=\"detailTickets\"></div><div id=\"logPane\" hidden><div id=\"log\"></div></div><h3 id=\"resultTitle\" hidden>최종 정산</h3><div id=\"result\" hidden></div></dialog><dialog id=\"actionDialog\" aria-labelledby=\"actionTitle\"><div class=\"dialogtop\"><h2 id=\"actionTitle\">노선 건설</h2><button id=\"actionClose\" aria-label=\"닫기\">닫기</button></div><div id=\"claim\"></div><div id=\"station\" hidden></div><div id=\"tunnel\" hidden></div><p id=\"actionError\" role=\"alert\"></p></dialog><dialog id=\"ticketDialog\" aria-labelledby=\"ticketTitle\"><h2 id=\"ticketTitle\">목적지 티켓 선택</h2><div id=\"pending\"></div><p id=\"ticketError\" role=\"alert\"></p></dialog>";root.prepend(style);container.append(root);
const assetURLs=new Map(),ownedURLs=[];function artURL(id){if(assetURLs.has(id))return assetURLs.get(id);let u=ctx.art?.(id)?.[0]||'';if(typeof u!=='string'||!(/^(data:image\/(?:png|jpeg|webp);base64,|blob:)/.test(u)))u='';if(u.startsWith('data:')){try{let comma=u.indexOf(','),bytes=Uint8Array.from(atob(u.slice(comma+1)),c=>c.charCodeAt(0));u=URL.createObjectURL(new Blob([bytes],{type:u.slice(5,u.indexOf(';'))}));ownedURLs.push(u)}catch{u=''}}assetURLs.set(id,u);return u}const cssArt=id=>artURL(id)?'url("'+artURL(id)+'")':'none';const pieceColors=['red','blue','green','yellow','black'];
for(const [key,id] of [['bg','bg'],['frame','frame-train'],['ticket','frame-ticket'],['deck','back-train'],['ticketback','back-ticket']])root.style.setProperty('--ttr-'+key,cssArt(id));
if(artURL('ui-table-bg'))root.style.setProperty('--ttr-bg',cssArt('ui-table-bg'));if(artURL('ui-table-bg')||artURL('bg'))root.classList.add('has-table-art');const titleArt=artURL('ui-title-logo');if(titleArt){const img=document.createElement('img');img.src=titleArt;img.alt='TICKET TO RIDE';root.querySelector('.ttr-brand').replaceChildren(img);}if(artURL('frame-ticket'))root.classList.add('has-ticket-art');if(artURL('back-train'))root.classList.add('has-deck-art');if(artURL('back-ticket'))root.classList.add('has-ticketback-art');
for(const [key,id] of [['action-normal','ui-action-normal'],['action-accent','ui-action-accent']]){const art=artURL(id);if(art)root.style.setProperty('--ttr-'+key,cssArt(id));}
const hudIcon=(id,fallback)=>{const u=artURL('ui-hud-'+id);return u?'<img class="ttr-hud-icon" alt="" src="'+u+'">':fallback};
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
let standingTurn=null;function afterRender(){const turn=s.phase==='ended'?null:s.turn;if(turn!==standingTurn){if(standingTurn!==null)ctx.standingAvatars?.set(standingTurn,0);standingTurn=turn;if(turn!==null)ctx.standingAvatars?.set(turn,2);}if(!net&&s.phase!=='ended')ctx.autosave?.(JSON.parse(JSON.stringify(s)));if(net){const label=guest?(lost?'연결 종료':waiting?'전송 중':'멀티플레이 참가'):(remote(s.turn)?'손님 행동 대기':net.remoteSeats?.some(i=>net.isLost(i))?'연결 종료 자리 AI 인계':'멀티플레이 방장');$('status').append(document.createTextNode(' · '+label));}const els=[...$('players').children];els.forEach((el,i)=>{let avatar=ctx.avatar?.(i,s.mapId==='nordic-2007'?36:28);if(avatar instanceof Node){let wrap=document.createElement('span');wrap.className='ttr-avatar';wrap.append(avatar);el.prepend(wrap)}if(speech.has(i)){let line=document.createElement('span');line.className='ttr-speech';line.dataset.ttrSpeech=i;line.textContent=speech.get(i);el.append(line)}});for(let line of [...speechLog].reverse()){let el=document.createElement('div');el.textContent=line;el.className='ttr-speech';$('log').prepend(el)}try{detachMaterial?.();detachMaterial=fx?.material?.([...root.querySelectorAll('.card')],{kind:'glare'})}catch{}}


let s,gameDifficulty="auto",selected=null,selectedCity=null,zoom=1,timer=null,panX=0,panY=0,focusTicket=null,lastRoutes=[],previousOwners={},gestureUntil=0,pendingAutoOpen=true;const $=id=>root.querySelector('[id="'+id+'"]'),pc=['#dc4545','#366bd1','#319a64','#dba628','#35343c'],colors={red:'#e23c38',green:'#229b4b',yellow:'#f5d129',blue:'#2378db',orange:'#ef8c23',purple:'#a34bc5',white:'#fff9ea',black:'#303038',gray:'#a4a4a4',wild:'linear-gradient(135deg,#e56d5d,#e4c154,#6ab77e,#6e8ed3)'},labels={red:'빨강',green:'초록',yellow:'노랑',blue:'파랑',orange:'주황',purple:'보라',white:'흰색',black:'검정',gray:'회색',wild:'기관차'};const m=()=>TTRCore.map(s),ko=id=>ttrCityKo(m(),id),ticketKo=t=>ko(t.a)+' – '+ko(t.b),localLog=msg=>{let value=String(msg);for(let c of Object.values(m().cities).sort((a,b)=>b.name.length-a.name.length))value=value.split(c.name).join(ko(c.id));for(let color of [...TTR_COLORS,'wild','gray'])value=value.replaceAll('공개 '+color+' 카드','공개 '+labels[color]+' 카드');return value},human=()=>!!s&&!destroyed&&!finished&&!waiting&&!lost&&s.turn===meSeat&&s.phase!=='ended',moves=()=>guest?(s?.moves||[]):TTRCore.legal(s);function act(a){try{$('actionError').textContent='';$('ticketError').textContent='';if(!human())return;if(guest){waiting=true;closeAction();render();afterRender();if(!net.move(a)){waiting=false;render();afterRender();$('status').textContent='전송 실패 · 다시 선택';}return;}if(!remoteMoveOK(s,meSeat,a))throw Error('합법 행동이 아닙니다');perform(a,meSeat);selected=null;selectedCity=null;closeAction();update();}catch(e){let el=$('actionDialog').open?$('actionError'):$('ticketDialog').open?$('ticketError'):$('status');el.textContent=e.message}}
function update(){render();afterRender();if(s.phase==='ended')detail('log');const event=pendingFx;pendingFx=null;if(event)presentTtr(event.before,event.a,event.p);if(host)net.publish(s);schedule()}
function finishNet(r){if(finished||destroyed||!r)return;finished=true;ctx.standingAvatars?.finish(r);clearTimeout(timer);if(!net)ctx.clearAutosave?.();fxPlay(r.ranking.some(x=>x.seat===meSeat&&x.rank===1)?'win':'lose');if(host)net.end(r);timer=setTimeout(()=>{if(!destroyed)ctx.finish(r)},ctx.delay?.(550)??550)}
function schedule(){clearTimeout(timer);if(destroyed||finished||!s||guest)return;if(s.phase==='ended'){finishNet(result(s));return;}if(s.turn!==meSeat&&!remote(s.turn)){const seat=s.turn;timer=setTimeout(()=>{if(destroyed||finished||s.turn!==seat||remote(seat))return;let p=ctx.players[seat],choice=game.botChoose(s,p.traits||{},ctx.rng,{seat,rivalSeats:p.rivalSeats||[]});perform(choice.move,seat);update()},ctx.delay?.(260)??260)}}
function start(){if(s||destroyed||guest)return;pendingAutoOpen=true;s=newGame({players:ctx.players,options:{mapId:$('edition').value},rng:ctx.rng});enter()}
function enter(){root.dataset.edition=s.mapId;root.dataset.playerCount=String(s.players.length);if(s.mapId==='nordic-2007')setupNordic();root.querySelector('.ttr-eu-legend').hidden=s.mapId!=='europe-2005';root.querySelector('.ttr-choose').hidden=true;root.querySelector('.layout').hidden=false;let banner=root.querySelector('.ttr-map-name');banner.hidden=false;banner.textContent=m().name;mapToolsTitle.textContent=m().name.replace(' (지도 검수판)','');update()}
function trainFace(c){return s?.mapId==='nordic-2007'?(artURL('nordic-traincard-'+c)||artURL('traincard-'+c)):artURL('traincard-'+c)}
function nordicFixed(el,key,label){if(!el)return;const u=artURL('nordic-button-'+key);el.setAttribute('aria-label',label);if(u){el.style.setProperty('--n-fixed','url("'+u+'")');el.classList.add('nordic-fixed')}else el.textContent=label}
function setupNordic(){
 const layout=root.querySelector('.layout'),top=root.querySelector('.ttr-top'),brand=root.querySelector('.ttr-brand');
 for(const [key,id] of [['bg','nordic-bg'],['panel','nordic-panel'],['normal','nordic-action-normal'],['accent','nordic-action-accent'],['deck','nordic-back-train'],['ticket','nordic-frame-ticket'],['ticketback','nordic-back-ticket']])if(artURL(id))root.style.setProperty('--n-'+key,cssArt(id));
 // Optional physical table art; retain previous presentation when assets are absent.
 for(const [key,id] of [['scene','nordic-scene-bg'],['market-tray','nordic-market-tray'],['ticket-mat','nordic-ticket-mat'],['hand-rack','nordic-hand-rack']]){
  if(artURL(id)){root.style.setProperty('--n-'+key,cssArt(id));root.classList.add('has-n-'+key);}
 }
 if(root.classList.contains('has-n-scene'))root.style.setProperty('--n-bg',cssArt('nordic-scene-bg'));
 const title=artURL('nordic-title');if(title){const im=new Image();im.src=title;im.alt='TICKET TO RIDE NORDIC COUNTRIES';brand.replaceChildren(im)}else brand.textContent='TICKET TO RIDE · 북유럽';
 layout.append($('players'),root.querySelector('.ttr-actions'));
 const view=$('tabTickets'),log=$('tabLog');root.querySelector('.ttr-action-row').append($('drawtickets'),view);root.querySelector('.mapfoot').append(log);
 nordicFixed(view,'tickets-view','목적지 보기');nordicFixed($('actionBuild'),'build','노선 건설');nordicFixed($('drawtickets'),'tickets-draw','목적지 뽑기');nordicFixed($('actionClose'),'cancel','취소');
 const help=document.createElement('div');help.className='nordic-rules';help.textContent='기관차는 일반 노선에 사용 불가. 터널·페리에서 사용 가능. 페리 기관차 대체: 임의 카드 3장. 9칸 특수 노선 대체: 임의 카드 4장당 1칸. 최다 목적지 완수 +10점.';root.querySelector('.ttr-tools-body').append(help);
}
function stackRear(c,n){const count=Math.min(3,Math.max(0,n-1)),u=trainFace(c);return Array.from({length:count},(_,i)=>{const layer=count-i,dx=layer*(count===1?11:count===2?7:5),dy=-layer*(count===1?9:count===2?5:3.5),style='--rear-x:'+dx+'px;--rear-y:'+dy+'px;--rear-z:'+(i+1);return u?'<img class="ttr-stack-rear" src="'+escapeHTML(u)+'" alt="" aria-hidden="true" draggable="false" style="'+style+'">':'<span class="ttr-stack-rear fallback" aria-hidden="true" style="'+style+'"></span>'}).join('')}
function card(c,txt,attrs=''){const u=trainFace(c),count=(txt||'').match(/<strong>(.*?)<\/strong>/)?.[1],n=count==null?null:Number(count);return `<button class="card ${u?'has-art':''} ${n===0?'empty-hand':''} ${c==='black'?'black-card':''}" style="--c:${colors[c]};--ink:${c==='black'?'white':'#151915'}" title="${labels[c]}" ${attrs}${count==null?` aria-label="${labels[c]} 카드"`:'' }>${u?`<img src="${u}" alt="">`:''}<span class="card-label">${labels[c]}</span>${count==null?'':`<strong>${count}</strong>`}</button>`}
function bounds(){const map=m(),w=map.width||870,h=map.height||565,el=root.querySelector('.board'),wide=matchMedia('(orientation:landscape)').matches;if(!wide||map.id==='nordic-2007'||!el.clientHeight)return [w,h];const ratio=Math.max(w/h,Math.min(3.2,el.clientWidth/el.clientHeight));return [Math.round(h*ratio),h]}
function updateView(){let [w,h]=bounds(),vw=w/zoom,vh=h/zoom;panX=Math.max(0,Math.min(w-vw,panX));panY=Math.max(0,Math.min(h-vh,panY));$('map').setAttribute('viewBox',`${panX} ${panY} ${vw} ${vh}`);$('zoomlabel').textContent=Math.round(zoom*100)+'%'}
function scaleTo(z,x=.5,y=.5){let [w,h]=bounds(),nx=Math.max(1,Math.min(4,z));panX+=w*x*(1/zoom-1/nx);panY+=h*y*(1/zoom-1/nx);zoom=nx;updateView()}
function showAction(kind){$('actionError').textContent='';$('actionTitle').innerHTML=kind==='station'?icon('station')+' 기차역 건설':kind==='tunnel'?icon('tunnel')+' 터널 추가 지불':(selected&&m().routes.find(r=>r.id===selected)?.ferry?icon('ferry')+' ':'')+'노선 건설';for(let id of ['claim','station','tunnel'])$(id).hidden=id!==kind;$('actionClose').hidden=kind==='tunnel';if(!$('actionDialog').open)$('actionDialog').showModal()}
function closeAction(){if($('actionDialog').open)$('actionDialog').close()}
const layoutCache=new Map();
// Legacy portrait artwork is never stretched into the new card format.
for(const [key,id] of [['frame','frame-train'],['ticket','frame-ticket'],['deck','back-train'],['ticketback','back-ticket']]){
 const u=artURL(id);if(!u)continue;root.style.setProperty('--ttr-'+key,'none');
 const im=new Image();im.onload=()=>{if(root.isConnected&&im.naturalWidth>im.naturalHeight)root.style.setProperty('--ttr-'+key,cssArt(id))};im.src=u;
}
const rotateHint=document.createElement('p');rotateHint.className='ttr-rotate-hint';rotateHint.textContent='가로 화면 권장 · 휴대폰을 돌리면 지도 중심 UI로 전환';root.querySelector('.ttr-choose').append(rotateHint);
// A decorative paper silhouette in map coordinates. Routes, cities and hit targets stay untouched.
let nordicPaperSequence=0;
function nordicPaperEdge(svg,w,h){
 const world=svg.querySelector(':scope > g');if(!world||world.querySelector('.nordic-paper'))return;
 const ns='http://www.w3.org/2000/svg',make=(tag,attrs={})=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
 const background=[...world.children].filter(el=>el.localName!=='g'),first=background[0];if(!first)return;
 const unit=Math.min(w,h)/800,pts=[],inset=(i,seed)=>unit*(3+9*Math.pow(Math.abs(Math.sin(i*2.19+seed)*Math.cos(i*.67+seed)),1.7)+5*Math.pow(Math.abs(Math.sin(i*.38+seed)),6));
 // Irregular, fine torn fibres along all four sides, with slightly broken corners.
 const edge=(n,point,seed)=>{for(let i=0;i<=n;i++){const t=i/n;pts.push(point(t,inset(i,seed)));}};
 edge(57,(t,d)=>[18*unit+t*(w-36*unit),d],1);
 edge(78,(t,d)=>[w-d,18*unit+t*(h-36*unit)],3);
 edge(57,(t,d)=>[w-18*unit-t*(w-36*unit),h-d],5);
 edge(78,(t,d)=>[d,h-18*unit-t*(h-36*unit)],7);
 const d=pts.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ')+' Z';
 const id='ttr-nordic-paper-'+(++nordicPaperSequence),defs=make('defs'),clip=make('clipPath',{id,clipPathUnits:'userSpaceOnUse'});clip.append(make('path',{d}));defs.append(clip);svg.prepend(defs);
 const paper=make('g',{class:'nordic-paper','pointer-events':'none'}),inner=make('g',{'clip-path':'url(#'+id+')'});world.insertBefore(paper,first);paper.append(inner);
 for(const el of background){if(el.localName==='rect'&&el.getAttribute('fill')==='#f7efda')continue;inner.append(el);}
 // Remove the original flat wash; add softly layered scorched ink at the torn perimeter.
 for(const el of background)if(el.parentNode===world)el.remove();
 const stroke=(width,color,opacity)=>inner.append(make('path',{d,fill:'none',stroke:color,'stroke-width':width*unit,'stroke-opacity':opacity,'stroke-linejoin':'round','stroke-linecap':'round'}));
 stroke(40,'#a17b48',.11);stroke(28,'#986539',.18);stroke(17,'#80502b',.32);stroke(9,'#5c321c',.54);stroke(3,'#392315',.82);
 paper.append(make('path',{d,fill:'none',stroke:'#6f492b','stroke-width':1.6*unit,'stroke-opacity':.86,'stroke-linejoin':'round'}));
}
let mapWidget=null,mapSignature='',mapLayout=null,mapFilter='all',mapKey='',mapSelect=null;
function board(){
 let [w,hg]=bounds(),map=m(),bg=artURL('map-'+s.mapId);
 let key=s.mapId+':'+!!bg+':'+w+'x'+hg;if(!layoutCache.has(key))layoutCache.set(key,ttrLayout(map,w,hg,!!bg));let layout=layoutCache.get(key);mapLayout=layout;
 let hostEl=root.querySelector('.board');hostEl.style.setProperty('--map-ratio',hg/w);
 if(!mapWidget||mapKey!==key){
  mapWidget?.destroy();hostEl.replaceChildren();mapKey=key;mapSignature='';
  mapWidget=mountBoardMap(hostEl,{width:w,height:hg,background:bg,compactRail:true,fillViewport:()=>s.mapId==='nordic-2007'&&matchMedia('(orientation:portrait)').matches,alignTop:()=>s.mapId==='nordic-2007'&&matchMedia('(orientation:portrait)').matches,gestureEnabled:()=>!dragMaster?.active,onCamera(c){zoom=c.zoom;$('zoomlabel').textContent=Math.round(c.zoom*100)+'%';$('zoomlabel').title=['전체 지도','지역 확대','정밀 조작'][c.level];},onSelect(id,d){
   if(d.kind==='route'){mapTools.open=false;selected=d.routeId;claim();showAction('claim');}
   else if(m().rules.stations&&human()&&s.phase==='action'&&!s.drawn){selectedCity=d.cityId;station();showAction('station');}
  }});
  mapWidget.root.querySelector('.bm-main').id='map';
  if(s.mapId==='nordic-2007')nordicPaperEdge(mapWidget.root.querySelector('.bm-main'),w,hg);
  if(!$('bm-filter')){const filter=document.createElement('select');filter.id='bm-filter';filter.setAttribute('aria-label','노선 필터');filter.innerHTML='<option value="all">전체 노선</option><option value="available">건설 가능</option><option value="mine">내 노선</option>';filter.onchange=()=>{mapFilter=filter.value;mapWidget?.setFilter(mapFilter);updateMapSelect()};mapBar.insertBefore(filter,$('minus'));
   mapSelect=document.createElement('select');mapSelect.id='bm-direct';mapSelect.setAttribute('aria-label','지도 대상 직접 선택');mapSelect.onchange=()=>{const id=mapSelect.value;mapSelect.value='';if(id)mapWidget?.select(id)};mapFoot.append(mapSelect);
   const hint=root.querySelector('.mapfoot span');if(hint)hint.textContent='핀치 확대 · 터치 후보 선택';
  }
  mapWidget.setFilter(mapFilter);
 }
 let t=map.tickets.find(t=>t.id===focusTicket),options=human()&&s.phase==='action'&&!s.drawn?TTRCore.claimOptions(s,meSeat):[],eligible=new Set(options.map(a=>a.route)),preview=new Set(options.filter(a=>previewColor==='wild'?a.wild>0:a.color===previewColor).map(a=>a.route)),suggested=new Set(t?ticketPath(t).ids:[]);
 let signature=JSON.stringify([s.mapId,s.owners,s.stations,[...eligible].sort(),focusTicket,selected,previewColor,actionMode,[...preview].sort(),human()&&s.phase==='action'&&!s.drawn]);if(signature===mapSignature)return;mapSignature=signature;
 let items=layout.routes.map(g=>{let {r,a,b}=g,owner=s.owners[r.id],built=owner!==undefined,col=built?pc[owner]:({black:'#41424b',gray:'#adada7',white:'#f9f4e6'}[r.color]||colors[r.color]);let label=a.ko+' – '+b.ko+' · '+r.length+'칸 '+labels[r.color]+(r.tunnel?' · 터널':'')+(r.ferry?' · 페리 '+r.ferry:'')+(built?' · '+nameOf(owner)+' 소유':'');if(r.lanes>1)label+=' · 복선 '+(r.lane+1);return {id:'route:'+r.id,routeId:r.id,kind:'route',points:g.samples.map(p=>({x:p.x,y:p.y})),slots:built?g.slots.map(q=>({...q,sw:q.sw*1.04,sh:q.sh*1.38})):g.slots,color:col,label,built,mine:owner===meSeat,eligible:eligible.has(r.id),selected:selected===r.id,tunnel:!!r.tunnel,ferry:r.ferry||0,piece:built?artURL('piece-train-'+pieceColors[owner]):'',loco:artURL('symbol-locomotive')};});
 items.push(...layout.points.map(c=>{let o=s.stations[c.id];return{id:'city:'+c.id,cityId:c.id,kind:'node',x:c.x,y:c.y,label:c.ko,degree:map.routes.filter(r=>r.a===c.id||r.b===c.id).length,marked:!!t&&(c.id===t.a||c.id===t.b),color:o===undefined?'#c8a164':pc[o],station:o!==undefined,stationImage:o===undefined?'':artURL('piece-station-'+pieceColors[o]),disabled:!(map.rules.stations&&human()&&s.phase==='action'&&!s.drawn&&s.stations[c.id]===undefined)};}));
 mapWidget.setData(items);
 const worldGroup=mapWidget.root.querySelector('.bm-main > g'),worldLayers=Array.from(worldGroup?.children||[]).filter(el=>el.localName==='g'&&!el.classList.contains('nordic-paper'));
 const groups=worldLayers[0]?.children||[];
 if(s.mapId==='nordic-2007')decorateNordicPins(mapWidget.root.querySelector('.bm-main'),worldLayers[1]);
 items.filter(d=>d.kind==='route').forEach((d,i)=>{const el=groups[i];if(!el)return;const route=map.routes.find(r=>r.id===d.routeId);el.classList.add(d.built?'ttr-rail-built':'ttr-rail-empty');el.style.setProperty('--rail',d.color);el.style.setProperty('--rail-edge',route.color==='white'?'#a18a58':route.color==='gray'?'#5d5d60':'#514634');if(!d.built&&!TTRCore.open(s,route,meSeat))el.classList.add('ttr-rail-blocked');if(d.eligible)el.classList.add('ttr-rail-available');if(d.selected)el.classList.add('ttr-rail-selected');if(actionMode==='build'&&!d.built&&d.eligible)el.classList.add('ttr-rail-action');if(suggested.has(d.routeId)&&!d.built)el.classList.add('ttr-rail-suggested');if(previewColor&&!d.built)el.classList.add(preview.has(d.routeId)?'ttr-rail-preview':'ttr-rail-muted');decorateTtrRail(el,d);});
 // Built pieces are painted above printed slots, but below city markers.
 for(const el of Array.from(groups))if(el.classList.contains('ttr-rail-built'))el.parentNode.append(el);
 mapItems=items;updateMapSelect();
}
let nordicPinSequence=0;
function decorateNordicPins(svg,layer){
 if(!svg||!layer)return;
 const ns='http://www.w3.org/2000/svg',make=(tag,attrs)=>{const el=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el;};
 let defs=svg.querySelector(':scope > defs.nordic-pin-defs');
 if(!defs){const id='ttr-nordic-pin-'+(++nordicPinSequence);defs=make('defs',{class:'nordic-pin-defs','data-pin-id':id});const g=make('radialGradient',{id,cx:'32%',cy:'25%',r:'75%'});for(const [offset,color] of [['0%','#ffffff'],['30%','#f2f6f3'],['55%','#c8d5d8'],['79%','#7a909b'],['90%','#d8e0df'],['100%','#526673']])g.append(make('stop',{offset,'stop-color':color}));defs.append(g);svg.prepend(defs);}
 const fill='url(#'+defs.getAttribute('data-pin-id')+')';
 for(const group of layer.children){const pin=group.querySelector('circle[r="5.5"],circle[r="6.7"]');if(!pin)continue;pin.classList.add('nordic-city-pin');pin.style.setProperty('--n-pin-fill',fill);}
}
function decorateTtrRail(el,d){
 const segs=el.lastElementChild,NS='http://www.w3.org/2000/svg';if(!segs)return;
 const node=(parent,tag,attrs)=>{const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));parent.append(n);return n};
 if(!d.built){for(const [i,q] of d.slots.entries()){const {x,y,sw,sh,ang}=q,rot='rotate('+ang*180/Math.PI+' '+x+' '+y+')';node(segs,'rect',{class:'ttr-slot-inset',x:x-sw*.36,y:y-sh*.25,width:sw*.72,height:sh*.50,rx:Math.min(1,sh*.15),transform:rot,'pointer-events':'none'});node(segs,'rect',{class:'ttr-slot-edge',x:x-sw*.46,y:y-sh*.40,width:sw*.92,height:sh*.80,rx:Math.min(1.5,sh*.18),transform:rot,'pointer-events':'none'});if(s.mapId==='europe-2005'||s.mapId==='nordic-2007'){if(d.tunnel)node(segs,'path',{class:'ttr-eu-tunnel-marker',d:'M'+(x-sw*.35)+' '+(y-sh*.33)+'v'+(sh*.66)+'m'+(sw*.7)+' '+(-sh*.66)+'v'+(sh*.66),transform:rot});if(i<d.ferry){const a=Math.min(sw*.23,sh*.31);node(segs,'path',{class:'ttr-eu-ferry-marker',d:'M'+x+' '+(y-a)+'L'+(x+a)+' '+y+'L'+x+' '+(y+a)+'L'+(x-a)+' '+y+'Z',transform:rot});if(d.loco)node(segs,'image',{href:d.loco,x:x-a,y:y-a,width:a*2,height:a*2,transform:rot})}}}return;}
 const center=node(el,'path',{class:'ttr-owned-center',d:d.points.map((p,i)=>(i?'L':'M')+p.x+' '+p.y).join(' '),stroke:d.color,'vector-effect':'non-scaling-stroke'});el.insertBefore(center,segs);
 // The owner colour and chassis remain visible even when piece art is missing or transparent.
 for(const q of d.slots){const {x,y,sw,sh,ang}=q,g=node(segs,'g',{class:'ttr-occupied-piece',transform:'translate('+x+' '+y+') rotate('+ang*180/Math.PI+')','pointer-events':'none'}),round=Math.min(2,sh*.20);
 node(g,'rect',{class:'ttr-piece-outline',x:-sw*.5,y:-sh*.5,width:sw,height:sh,rx:round,fill:'#201913',stroke:'#211711','stroke-width':2.1});
 node(g,'rect',{x:-sw*.46,y:-sh*.46,width:sw*.92,height:sh*.78,rx:round,fill:d.color,stroke:'#211a15','stroke-width':.8});
 if(d.piece)node(g,'image',{href:d.piece,x:-sw*.46,y:-sh*.47,width:sw*.92,height:sh*.82,preserveAspectRatio:'none'});
 node(g,'rect',{class:'ttr-piece-rim',x:-sw*.45,y:-sh*.45,width:sw*.90,height:sh*.90,rx:round});
 // Owner-coloured roof stripe is deliberately independent of the illustration.
 node(g,'rect',{x:-sw*.40,y:-sh*.43,width:sw*.80,height:Math.max(.8,sh*.17),rx:.45,fill:d.color,stroke:'#fff6d8','stroke-width':.45});
 node(g,'path',{d:'M'+(-sw*.37)+' '+(-sh*.37)+'H'+(sw*.37),stroke:'#fff','stroke-opacity':.66,'stroke-width':.65,fill:'none'});
 for(const xx of [-sw*.29,sw*.29])node(g,'circle',{cx:xx,cy:sh*.37,r:Math.min(sh*.14,sw*.12),fill:'#201b17',stroke:'#c9b68e','stroke-width':.45});
 }
}
let mapItems=[],previewColor=null,actionMode=null;
function updateMapSelect(){if(!mapSelect)return;mapSelect.replaceChildren();const first=document.createElement('option');first.value='';first.textContent='노선 직접 선택';mapSelect.append(first);for(const d of mapItems){if(d.disabled||d.kind==='route'&&!(mapFilter==='all'||mapFilter==='available'&&d.eligible||mapFilter==='mine'&&d.mine))continue;const o=document.createElement('option');o.value=d.id;o.textContent=d.label;mapSelect.append(o);}}
function highlightTicket(id){actionMode=null;previewColor=null;syncActionMode();for(const b of $('hand').querySelectorAll('[data-ttr-color]'))b.setAttribute('aria-pressed','false');if($('detailDialog').open)$('detailDialog').close();focusTicket=focusTicket===id?null:id;board();for(let el of $('tickets').querySelectorAll('[data-ticket]'))el.classList.toggle('picked',el.dataset.ticket===focusTicket);$('mapfocus').textContent=focusTicket?'목적지 강조 해제':'목적지 강조 없음';if(focusTicket){let t=m().tickets.find(t=>t.id===focusTicket);$('mapfocus').textContent=ko(t.a)+' ↔ '+ko(t.b);}}
function claim(){let r=m().routes.find(r=>r.id===selected);if(!r){$('claim').textContent='지도에서 노선 선택';return}let ok=human()&&s.phase==='action'&&!s.drawn&&TTRCore.open(s,r,meSeat)&&s.players[meSeat].trains>=r.length;let html=`${ko(r.a)} – ${ko(r.b)} · ${r.length}칸 ${labels[r.color]}${r.tunnel?' · 터널':''}${r.ferry?' · 필수 기관차 '+r.ferry:''}`;if(s.mapId==='nordic-2007')html+='<div class="ttr-eu-panel">'+(r.special9?'<p>9칸 특수 노선: 부족한 카드 1장당 임의 카드 4장으로 대체.</p>':r.ferry?'<p>페리: 기관차 '+r.ferry+'칸 필요. 임의 카드 3장으로 기관차 1장 대체 가능.</p>':r.tunnel?'<p>터널: 기관차 사용 가능, 공개 카드 최대 3장에 따라 추가 지불.</p>':'<p>일반 노선: 기관차 사용 불가.</p>')+'</div>';if(s.mapId==='europe-2005')html+='<div class="ttr-eu-panel">'+(r.tunnel?'<p>'+icon('tunnel','▥')+' 터널: 기본 지불 후 덱에서 최대 3장 공개. 일치 색과 기관차만큼 추가 지불.</p>':'')+(r.ferry?'<p>'+icon('ferry','◆')+' 페리: 기관차 최소 '+r.ferry+'장 필수.</p>':'')+'</div>';let owner=s.owners[r.id];if(owner!==undefined)html+='<div class="ttr-route-owner">'+escapeHTML(nameOf(owner))+' 점유</div>';else if(!TTRCore.open(s,r,meSeat))html+='<div class="ttr-route-owner">복선 차단</div>';const hand=s.players[meSeat].hand,counts=(r.color==='gray'?TTR_COLORS:[r.color]).map(c=>labels[c]+' '+hand.filter(x=>x===c).length+'장');html+='<div class="ttr-pay-info">필요 '+r.length+'장 · 보유 열차 '+s.players[meSeat].trains+'량<br>보유 '+counts.join(' · ')+' · 기관차 '+hand.filter(x=>x==='wild').length+'장</div>';let opts=[];if(ok){if(m().rules.nordic)opts=TTRCore.claimOptions(s,meSeat).filter(a=>a.route===r.id).map(a=>({c:a.color,w:a.wild,sub:a.sub,pay:a.pay}));else for(let c of r.color==='gray'?TTR_COLORS:[r.color])for(let w=0;w<=r.length;w++)if(TTRCore.payment(s.players[meSeat].hand,r,c,w))opts.push({c,w,sub:0});}html+=opts.map((o,i)=>`<button data-pay="${i}">${labels[o.c]} ${r.length-o.w-o.sub} + 기관차 ${o.w}${o.sub?' + 대체 '+o.sub*(r.special9?4:3)+'장':''}</button>`).join('');if(!opts.length)html+='<div class="muted">현재 건설 불가</div>';$('claim').innerHTML=html;$('claim').querySelectorAll('[data-pay]').forEach(e=>e.onclick=()=>{let o=opts[+e.dataset.pay],a={type:'claim',route:r.id,color:o.c,wild:o.w,sub:o.sub};if(o.sub){let n=o.sub*(r.special9?4:3),rest=[...s.players[meSeat].hand];for(let c of [...Array(r.length-o.w-o.sub).fill(o.c),...Array(o.w).fill('wild')])rest.splice(rest.indexOf(c),1);let el=document.createElement('div');el.innerHTML='<p>대체 카드 '+n+'장 선택</p>'+rest.map((c,i)=>`<label class="ticket"><input type="checkbox" value="${i}"> ${labels[c]}</label>`).join('')+'<button data-ui-role="button-primary">지불 확정</button>'; $('claim').replaceChildren(el);if(s.mapId==='nordic-2007')nordicFixed(el.querySelector('button'),'confirm','건설 확정');el.querySelector('button').onclick=()=>{let extra=[...el.querySelectorAll('input:checked')].map(x=>rest[+x.value]);if(extra.length!==n){$('actionError').textContent='대체 카드 '+n+'장 선택 필요';return}act({...a,extra})};}else if(s.mapId==='nordic-2007'){const panel=document.createElement('div');panel.className='ttr-eu-panel';panel.innerHTML='<p>'+escapeHTML(ko(r.a)+' – '+ko(r.b))+' · '+escapeHTML(labels[o.c])+' '+(r.length-o.w)+'장 / 기관차 '+o.w+'장</p><button data-ui-role="button-primary">건설 확정</button><button data-back>취소</button>';$('claim').replaceChildren(panel);const confirm=panel.querySelector('[data-ui-role]'),cancel=panel.querySelector('[data-back]');nordicFixed(confirm,'confirm','건설 확정');nordicFixed(cancel,'cancel','취소');confirm.onclick=()=>act(a);cancel.onclick=()=>claim()}else act(a)})}
function legacyStation(){let el=$('station');el.innerHTML='';if(!m().rules.stations)return;let cities=Object.values(m().cities),opts=human()?moves().filter(a=>a.type==='station'):[];el.innerHTML='<hr><b>기차역 건설</b><p class="muted">도시를 누르거나 선택</p><select id="stationcity"><option value="">도시 선택</option>'+cities.map(c=>`<option value="${c.id}" ${selectedCity===c.id?'selected':''} ${s.stations[c.id]!==undefined?'disabled':''}>${ko(c.id)}</option>`).join('')+'</select><div id="stationpay"></div>';$('stationcity').onchange=e=>{selectedCity=e.target.value;station()};let a=opts.filter(a=>a.city===selectedCity);$('stationpay').innerHTML=a.map((o,i)=>`<button data-st="${i}">${labels[o.color]} · 기관차 ${o.wild}</button>`).join('')||'<span class="muted">현재 선택 가능한 지불 없음</span>';$('stationpay').querySelectorAll('[data-st]').forEach(e=>e.onclick=()=>act(a[+e.dataset.st]))}
function legacyTunnel(){let el=$('tunnel');el.innerHTML='';if(!human()||s.phase!=='tunnel')return;let t=s.tunnel,opts=moves();el.innerHTML='<hr><b>터널 추가 비용 '+t.extra+'장</b><p>'+t.revealed.map(c=>labels[c]).join(' / ')+'</p>'+opts.map((a,i)=>`<button data-tun="${i}">${a.type==='tunnel-cancel'?'포기 (턴 종료)': '추가 지불 · 기관차 '+a.wild}</button>`).join('');el.querySelectorAll('[data-tun]').forEach(e=>e.onclick=()=>act(opts[+e.dataset.tun]))}

function station(){
 if(s.mapId!=='europe-2005'){legacyStation();return}
 const el=$('station'),used=Object.values(s.stations).filter(p=>p===meSeat).length,cost=used+1,remaining=m().rules.stations-used;
 const opts=human()&&s.phase==='action'&&!s.drawn?moves().filter(a=>a.type==='station'):[];
 const payable=new Set(opts.map(a=>a.city)),cities=Object.values(m().cities);
 el.innerHTML='<div class="ttr-eu-panel"><h3>'+icon('station','역')+' 남은 기차역 '+remaining+'/3</h3><p>이번 건설 비용: '+cost+'장 (같은 색 열차 카드 또는 기관차)</p><p class="muted">기차역 하나당 인접한 상대 노선 1개를 최종 티켓 정산에 사용할 수 있어. 남긴 기차역은 개당 4점.</p><select id="stationcity" aria-label="기차역 위치"><option value="">도시 선택</option>'+cities.map(c=>'<option value="'+c.id+'" '+(selectedCity===c.id?'selected':'')+' '+(!payable.has(c.id)?'disabled':'')+'>'+escapeHTML(ko(c.id))+(s.stations[c.id]!==undefined?' · 이미 기차역 있음':'')+'</option>').join('')+'</select><div id="stationpay"></div></div>';
 $('stationcity').onchange=e=>{selectedCity=e.target.value;station()};
 const choices=opts.filter(a=>a.city===selectedCity),adj=m().routes.filter(r=>(r.a===selectedCity||r.b===selectedCity)&&s.owners[r.id]!==undefined&&s.owners[r.id]!==meSeat);
 $('stationpay').innerHTML=(selectedCity?'<p class="muted">'+(adj.length?'현재 빌릴 수 있는 상대 노선: '+adj.map(r=>escapeHTML(ko(r.a)+' – '+ko(r.b))).join(' / '):'현재 인접한 상대 노선 없음. 이후 확보된 노선도 최종 정산에서 사용 가능.')+'</p>':'')+'<div class="ttr-eu-pay">'+choices.map((o,i)=>'<button data-st="'+i+'">'+(cost-o.wild?escapeHTML(labels[o.color])+' '+(cost-o.wild)+'장 ':'')+(o.wild?'기관차 '+o.wild+'장':'')+'</button>').join('')+'</div>'+(!choices.length?'<p class="muted">'+(remaining===0?'남은 기차역 없음':!selectedCity?'도시를 선택하세요':'현재 지불 불가')+'</p>':'');
 $('stationpay').querySelectorAll('[data-st]').forEach(e=>e.onclick=()=>act(choices[+e.dataset.st]));
}
function tunnel(){
 if(s.mapId!=='europe-2005'&&s.mapId!=='nordic-2007'){legacyTunnel();return}
 const el=$('tunnel');el.innerHTML='';if(!human()||s.phase!=='tunnel')return;
 const t=s.tunnel,r=m().routes.find(r=>r.id===t.route),opts=moves(),pay=opts.filter(a=>a.type==='tunnel-pay');
 const revealed=t.revealed.map(c=>{const match=c==='wild'||!t.allWild&&c===t.color;return '<div class="ttr-eu-reveal '+(match?'match':'')+'">'+card(c,labels[c],'disabled')+'<b>'+escapeHTML(labels[c])+(match?' · 추가 비용':'')+'</b></div>'}).join('');
 el.innerHTML='<div class="ttr-eu-panel"><h3>'+escapeHTML(ko(r.a)+' – '+ko(r.b))+' · '+r.length+'칸</h3><p>기본 지불: '+(t.allWild?'기관차':escapeHTML(labels[t.color]))+' 계열 · '+r.length+'장</p><div class="ttr-eu-cards">'+revealed+'</div><h3>추가 지불 '+t.extra+'장</h3><p class="muted">노란 테두리 카드만 추가 비용에 포함. 포기하면 기본 지불 카드를 돌려받고 턴 종료.</p><div class="ttr-eu-pay">'+pay.map((a,i)=>'<button data-eupay="'+i+'">'+(t.extra===0?'추가 비용 없음 · 건설 확정':(t.extra-a.wild?escapeHTML(labels[t.color])+' '+(t.extra-a.wild)+'장 ':'')+(a.wild?'기관차 '+a.wild+'장':''))+'</button>').join('')+'</div>'+(!pay.length?'<p>추가 지불할 카드가 부족해.</p>':'')+'<button id="euTunnelCancel">건설 포기 (턴 종료)</button></div>';
 el.querySelectorAll('[data-eupay]').forEach(e=>e.onclick=()=>act(pay[+e.dataset.eupay]));$('euTunnelCancel').onclick=()=>act({type:'tunnel-cancel'});
}
function europeTicketPlan(me){if(s.mapId!=='europe-2005')return null;return TTRCore.stationScore(m(),s.owners,s.stations,meSeat,me.tickets.map(id=>m().tickets.find(t=>t.id===id)).filter(Boolean))}
function europeResult(){const esc=escapeHTML,sgn=n=>(n>=0?'+':'')+n;return '<div class="ttr-eu-total">'+s.result.ranking.map(r=>'<article><details '+(r.player===meSeat?'open':'')+'><summary>'+(s.result.winners.includes(r.player)?'🏆 ':'')+esc(nameOf(r.player))+' · '+r.total+'점</summary><div class="scoreline"><span>노선 점수</span><b>'+r.route+'</b></div>'+r.tickets.map(t=>'<div class="scoreline"><span>'+esc(ticketKo(t))+(t.kind==='long'?' · 장거리':'')+'</span><b class="'+(t.done?'gain':'loss')+'">'+sgn(t.done?t.points:-t.points)+'</b></div>').join('')+'<div class="scoreline"><span>목적지 합계</span><b>'+sgn(r.ticketPoints)+'</b></div><div class="scoreline"><span>미사용 기차역 '+(3-r.stationsUsed)+'개 × 4</span><b>+'+r.stationPoints+'</b></div><div class="scoreline"><span>최장 노선 '+r.longest+'칸</span><b>+'+r.bonus+'</b></div>'+((r.borrowed||[]).length?'<p class="muted">기차역으로 사용한 상대 노선: '+r.borrowed.map(id=>{const route=m().routes.find(x=>x.id===id);return route?esc(ko(route.a)+' – '+ko(route.b)):esc(id)}).join(' / ')+'</p>':'')+'<div class="scoreline total"><span>최종 점수</span><b>'+r.total+'</b></div></details></article>').join('')+'</div>'}
function ticketPath(t){const map=m(),dist=new Map(Object.keys(map.cities).map(id=>[id,Infinity])),prev=new Map(),seen=new Set();dist.set(t.a,0);while(seen.size<dist.size){let u=null,best=Infinity;for(const [id,d] of dist)if(!seen.has(id)&&d<best){u=id;best=d}if(u===null)break;if(u===t.b){const ids=[];for(let v=t.b;v!==t.a;){const p=prev.get(v);if(!p)break;ids.push(p.route);v=p.from}return {remaining:best,ids}}seen.add(u);for(const r of map.routes){let v=r.a===u?r.b:r.b===u?r.a:null;if(!v||seen.has(v))continue;const owned=s.owners[r.id]===meSeat;if(!owned&&!TTRCore.open(s,r,meSeat))continue;const next=best+(owned?0:r.length);if(next<dist.get(v)){dist.set(v,next);prev.set(v,{from:u,route:r.id})}}}return {remaining:Infinity,ids:[]}}
function ticketRemaining(t){return ticketPath(t).remaining}
function nordicTicketFace(t,status=''){
 const done=status==='✓ 완료',from=escapeHTML(ko(t.a)),to=escapeHTML(ko(t.b));
 return '<span class="n-ticket-face'+(artURL('nordic-frame-ticket')?' has-n-ticket-art':'')+'"><span class="n-ticket-name from" title="'+from+'">'+from+'</span><span class="n-ticket-name to" title="'+to+'">'+to+'</span><span class="n-ticket-text'+(done?' complete':'')+'"><small>목적지 연결</small><strong>'+escapeHTML(status||'두 도시를 연결하세요')+'</strong></span><b class="n-ticket-points" aria-label="'+t.points+'점">'+t.points+'</b></span>';
}
function nordicHeldTicket(t,id,done,rem){const status=done?'✓ 완료':Number.isFinite(rem)?'최소 '+rem+'칸 남음':'연결 경로 없음';return '<button type="button" class="ticket ttr-ticket-card n-ticket-card '+(done?'done ':'')+(focusTicket===id?'picked':'')+'" data-ticket="'+escapeHTML(id)+'" aria-label="'+escapeHTML(ticketKo(t)+' '+t.points+'점 '+status)+'">'+nordicTicketFace(t,status)+'</button>';}

function render(){let me=s.players[meSeat],active=human()&&s.phase==='action',legal=active?moves():[];if(!active||s.drawn||!me.hand.includes(previewColor))previewColor=null;if(!active||(actionMode==='build'&&!legal.some(a=>a.type==='claim'))||(actionMode==='draw'&&!legal.some(a=>a.type==='draw')))actionMode=null;$('players').innerHTML=s.players.map((p,i)=>`<div class="player ${s.turn===i&&s.phase!=='ended'?'active':''}" style="--p:${pc[i]}"><div class="ttr-pinfo"><b title="${escapeHTML(nameOf(i))}">${escapeHTML(nameOf(i))}</b><div class="ttr-stats"><span>${hudIcon('score','')}<span data-ba-major="score-total" data-ba-value="${p.score}">${p.score}</span>${m().rules.firstJourney?"/6":"점"}</span><span aria-label="남은 열차">${hudIcon('train','🚃')}${p.trains}</span><span aria-label="보유 카드">${hudIcon('cards','▤')}${p.handCount??p.hand.length}</span>${m().rules.stations?' <span class="ttr-station-stat" title="남은 기차역">'+icon('station','역')+(m().rules.stations-Object.values(s.stations).filter(x=>x===i).length)+'</span>':''}</div></div></div>`).join('');ctx.numberMotion?.paintSlots?.($('players'));let changed=Object.keys(s.owners).filter(id=>previousOwners[id]!==s.owners[id]);if(changed.length)lastRoutes=changed;previousOwners={...s.owners};if(focusTicket&&!me.tickets.includes(focusTicket))focusTicket=null;board();claim();station();tunnel();if(human()&&s.phase==='tunnel')showAction('tunnel');else if($('actionDialog').open&&(!human()||s.phase!=='action'))closeAction();$('stationButton').hidden=!m().rules.stations;$('stationButton').disabled=!legal.some(a=>a.type==='station');$('actionStation').hidden=!m().rules.stations;$('actionStation').disabled=$('stationButton').disabled;$('actionStation').innerHTML=icon('station','')+' 기차역';$('mapfocus').textContent=focusTicket?ticketKo(m().tickets.find(t=>t.id===focusTicket)):'목적지 강조 없음';$('status').textContent=s.phase==='ended'?'게임 종료':`${s.turn===meSeat?'내 차례':escapeHTML(nameOf(s.turn))} · ${s.phase==='setup'?'시작 티켓 선택':s.phase==='tickets'?'추가 티켓 선택':s.phase==='tunnel'?'터널 추가 지불':s.drawn?'두 번째 카드 선택':'행동 선택'}${s.final!==null?' · 마지막 라운드':''}`;$('actionDraw').disabled=!legal.some(a=>a.type==='draw');$('actionBuild').disabled=!legal.some(a=>a.type==='claim');$('actionDraw').textContent=s.drawn?'1장 더 뽑기':'카드 2장 뽑기';if(s.mapId==='nordic-2007')nordicFixed($('actionDraw'),'draw',s.drawn?'1장 더 뽑기':'카드 뽑기');syncActionMode();$('markettitle').textContent=m().rules.firstJourney?'열차 카드 뽑기':'공개 카드 / 덱';$('market').innerHTML=s.face.map((c,i)=>card(c,labels[c],`data-face="${i}" ${legal.some(a=>a.type==='draw'&&a.source==='face'&&a.index===i)?'':'disabled'}`)).join('')+`<button ${artURL('back-train')?'':''}id="deck" ${legal.some(a=>a.type==='draw'&&a.source==='deck')?'':'disabled'}><span class="deck-count">덱 ${s.deckCount??(s.deck.length+s.discard.length)}장</span></button>`;$('market').querySelectorAll('[data-face]').forEach(e=>e.onclick=()=>act({type:'draw',source:'face',index:+e.dataset.face}));$('deck').onclick=()=>act({type:'draw',source:'deck'});const held=[...(m().rules.colors||TTR_COLORS),'wild'].map(c=>[c,me.hand.filter(x=>x===c).length]).filter(([,n])=>n>0);$('hand').style.setProperty('--groups',Math.max(1,held.length));$('hand').innerHTML=held.map(([c,n])=>`<div class="ttr-stack" data-layers="${Math.min(n,4)}" style="--stack-color:${colors[c]}">${stackRear(c,n)}${card(c,`${labels[c]} <strong>${n}</strong>`,`data-ttr-color="${c}" ${active&&!s.drawn?'':'disabled'} aria-label="${labels[c]} ${n}장" aria-pressed="${previewColor===c}"`)}</div>`).join('')||'<span class="ttr-hand-empty">보유 열차 카드 없음</span>';$('hand').querySelectorAll('[data-ttr-color]').forEach(el=>el.onclick=()=>{if(!active||s.drawn||dragMaster.active)return;actionMode=null;syncActionMode();previewColor=previewColor===el.dataset.ttrColor?null:el.dataset.ttrColor;$('hand').querySelectorAll('[data-ttr-color]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.ttrColor===previewColor)));board()});const euPlan=europeTicketPlan(me);$('tickets').innerHTML=me.tickets.map(id=>{let t=m().tickets.find(t=>t.id===id),done=TTRCore.connected(m(),s.owners,meSeat,t.a,t.b);const assist=!done&&!!euPlan?.ts.find(x=>x.id===id&&x.done),rem=done?0:ticketRemaining(t);if(s.mapId==='nordic-2007')return nordicHeldTicket(t,id,done,rem);return `<button class="ticket ttr-ticket-card ${done?'done':''} ${assist?'station-assist':''} ${focusTicket===id?'picked':''}" data-ticket="${id}" aria-label="${escapeHTML(ticketKo(t))}"><span class="ttr-endpoints">${s.mapId==='europe-2005'&&t.kind==='long'?'<span class="ttr-eu-ticket-tag">장거리</span>':''}<span title="${escapeHTML(ko(t.a))}">${escapeHTML(ko(t.a))}</span><span title="${escapeHTML(ko(t.b))}">↳ ${escapeHTML(ko(t.b))}</span></span><b class="ttr-ticket-points">${m().rules.firstJourney?'':t.points}</b><span class="ttr-progress">${done?'✓ 완료':assist?'역 이용 시 완료':Number.isFinite(rem)?'최소 '+rem+'칸 남음':m().rules.stations?'자체 노선 막힘':'연결 경로 없음'}</span></button>`}).join('');if(m().rules.firstJourney){$('tickets').innerHTML+=`<hr><b>완수 ${me.score}/6</b>`+me.completed.map(id=>{let t=m().tickets.find(t=>t.id===id);return `<div class="ticket">✓ ${ticketKo(t)}</div>`}).join('')+(me.coast?'<div class="ticket">'+icon('coast-bonus','✓')+' 해안 횡단 보너스</div>':'');}if(m().rules.stations)$('tickets').innerHTML+='<div class="muted">✓는 자체 노선 완료. 역 이용 표시는 현재 전체 티켓 기준 최적 정산 예상.</div>';$('tickets').querySelectorAll('[data-ticket]').forEach(el=>el.onclick=()=>highlightTicket(el.dataset.ticket));$('ticketCount').innerHTML=(s.mapId==='nordic-2007'?'<span class="n-ticket-deck" aria-hidden="true"></span>':hudIcon('ticket',''))+me.tickets.length+'장';$('drawtickets').textContent=m().rules.firstJourney?'목적지 2장 교체 (턴 종료)':'목적지 뽑기';if(s.mapId==='nordic-2007')nordicFixed($('drawtickets'),'tickets-draw','목적지 뽑기');$('drawtickets').disabled=!legal.some(a=>a.type===(m().rules.firstJourney?'replace-tickets':'tickets'));$('pending').innerHTML='';if(human()&&['setup','tickets'].includes(s.phase)){let min=Math.min(s.pending.length,s.phase==='setup'?m().rules.initialKeep:m().rules.ticketKeep);$('pending').innerHTML=`<p>${s.mapId==='nordic-2007'?'<span class="n-ticket-deck" aria-hidden="true"></span>':''}최소 ${min}장 선택${s.mapId==='europe-2005'&&s.phase==='setup'?' · 장거리 1장 포함, 미선택 티켓은 제외':''}</p>`+s.pending.map((id,i)=>{let t=m().tickets.find(t=>t.id===id);if(s.mapId==='nordic-2007')return '<label class="n-ticket-choice"><input type="checkbox" aria-label="'+escapeHTML(ticketKo(t)+' '+t.points+'점')+'" value="'+escapeHTML(id)+'" '+(i<min?'checked':'')+'>'+nordicTicketFace(t)+'</label>';return `<label class="ticket"><input type="checkbox" value="${id}" ${i<min?'checked':''}> ${ticketKo(t)} (${t.points}${t.kind==='long'?' · 장거리':''})</label>`}).join('')+'<button id="keep">선택 확정</button>';$('keep').onclick=()=>act({type:'keep',ids:[...$('pending').querySelectorAll('input:checked')].map(x=>x.value)});let check=()=>{$('keep').disabled=$('pending').querySelectorAll('input:checked').length<min};$('pending').querySelectorAll('input').forEach(e=>e.onchange=check);if((pendingAutoOpen||s.phase==='tickets')&&!$('ticketDialog').open)$('ticketDialog').showModal();if(!$('ticketDialog').open){let b=document.createElement('button');b.textContent='티켓 선택 열기';b.onclick=()=>{pendingAutoOpen=true;$('ticketDialog').showModal()};$('status').append(b)}}else if($('ticketDialog').open)$('ticketDialog').close();if(legal.some(a=>a.type==='pass'))$('status').innerHTML+='<button id="pass">행동 불가 · 넘기기</button>';if($('pass'))$('pass').onclick=()=>act({type:'pass'});$('log').textContent='';for(let l of [...s.log].reverse().slice(0,25)){let d=document.createElement('div');d.textContent=`${nameOf(l.p)}: ${localLog(l.msg)}`;$('log').append(d)}$('result').hidden=s.phase!=='ended';$('resultTitle').hidden=s.phase!=='ended';if(s.result&&s.mapId==='nordic-2007')$('result').innerHTML='<div class="ttr-eu-total">'+s.result.ranking.map(r=>'<article><details '+(r.player===meSeat?'open':'')+'><summary>'+(s.result.winners.includes(r.player)?'🏆 ':'')+escapeHTML(nameOf(r.player))+' · '+r.total+'점</summary><p>노선 '+r.route+'점 · 목적지 '+r.ticketPoints+'점 · 최다 완수 보너스 +'+r.bonus+'점</p>'+r.tickets.map(t=>'<div class="scoreline"><span>'+escapeHTML(ticketKo(t))+'</span><b class="'+(t.done?'gain':'loss')+'">'+(t.done?'+':'−')+t.points+'</b></div>').join('')+'</details></article>').join('')+'</div>';else if(s.result&&s.mapId==='europe-2005')$('result').innerHTML=europeResult();else if(s.result)$('result').textContent=m().rules.firstJourney?s.result.ranking.map(r=>`${s.result.winners.includes(r.player)?'🏆 ':''}${nameOf(r.player)}: ${r.total}장 (일반 ${r.regular}, 해안 횡단 ${r.coast?1:0})`).join('\n'):s.result.ranking.map(r=>`${nameOf(r.player)}: ${r.total}점 (노선 ${r.route}, 티켓 ${r.ticketPoints}, ${m().rules.nordic?"최다 티켓":"최장 "+r.longest+"칸"} +${r.bonus}${m().rules.stations?', 역 +'+r.stationPoints:''})`).join('\n');}
style.textContent+='\n.g-ticket-to-ride #hand [data-ttr-color]:not(:disabled){touch-action:none;cursor:grab}.g-ticket-to-ride .board.ttr-drag-target{outline:3px solid #eed38a;outline-offset:-3px}';
style.textContent+="\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-face{position:relative;display:block;aspect-ratio:3/2;width:100%;container-type:inline-size;overflow:hidden;background:var(--n-ticket,linear-gradient(145deg,#f7efdb,#e0cba3)) center/100% 100% no-repeat;border:1px solid #a5bfd3;border-radius:5px;color:#18354d;box-sizing:border-box}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #tickets .n-ticket-card{flex:0 0 auto;width:auto;height:100%;max-height:none;min-height:0;aspect-ratio:3/2;padding:0;display:block;background:transparent!important;border:0;border-radius:5px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #tickets .n-ticket-card .n-ticket-face{height:100%;width:100%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-name{position:absolute;top:6%;width:35%;height:14%;display:grid;place-items:center;text-align:center;line-height:1.05;font-size:clamp(8px,6.1cqw,21px);font-weight:900;overflow-wrap:anywhere;color:#17334d;text-shadow:0 1px #fff3d6;overflow:hidden}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-name.from{left:9%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-name.to{right:9%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-map{position:absolute;left:13%;top:23%;width:74%;height:51%;overflow:hidden;display:block}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-map svg{display:block;width:100%;height:100%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-points{position:absolute;right:8%;bottom:8%;width:14%;height:21%;display:grid;place-items:center;font-size:clamp(11px,10cqw,36px);line-height:1;color:#172e44;font-weight:950;text-shadow:0 1px #fff3d6;background:#f1dfb8e8;border:1px solid #8c7651;border-radius:50%;box-sizing:border-box}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-status{position:absolute;left:9%;bottom:9%;max-width:65%;font-size:clamp(7px,4.5cqw,14px);font-weight:800;padding:1px 4px;color:#fff;background:#26445cdd;border-radius:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-card.done .n-ticket-status{background:#267148}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-card.picked .n-ticket-face{outline:2px solid #f6bf50;outline-offset:-2px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #detailTickets .n-ticket-card{display:block;width:min(100%,340px);padding:0;min-height:0;margin:6px auto;background:transparent!important;border:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #pending .n-ticket-choice{position:relative;display:block;width:min(100%,300px);margin:8px auto;cursor:pointer}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #pending .n-ticket-choice input{position:absolute;z-index:2;left:2%;bottom:3%;width:18px;height:18px;accent-color:#267148}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #pending .n-ticket-choice:has(input:checked) .n-ticket-face{outline:3px solid #52b781;outline-offset:-3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-deck{display:inline-block;width:45px;aspect-ratio:3/2;background:var(--n-ticketback,linear-gradient(135deg,#762b3d,#391623)) center/100% 100% no-repeat;border:1px solid #c8a568;border-radius:3px;vertical-align:middle;margin-right:5px}\n";
style.textContent+="\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-text{position:absolute;left:8%;right:8%;top:29%;height:35%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3%;text-align:center;color:#18354d;line-height:1.15}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-text small{font-size:clamp(7px,4.2cqw,13px);font-weight:700;color:#695338}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-text strong{font-size:clamp(9px,7.2cqw,23px);font-weight:900;color:#18354d}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-text.complete strong{color:#267148}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-name{font-size:clamp(8px,5.8cqw,20px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .n-ticket-points{right:6.5%;bottom:9%;width:14%;height:21%;font-size:clamp(10px,9cqw,30px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .has-n-ticket-art .n-ticket-points{background:transparent;border:0;box-shadow:none}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #detailTickets .n-ticket-card{width:min(100%,265px);margin:5px auto}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #pending .n-ticket-choice{width:min(100%,265px)}\n";
style.textContent+="\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-market-panel,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-tray{background:transparent!important;border:0!important;border-image:none!important;box-shadow:none!important;padding:3px 4px!important;border-radius:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market{overflow:visible;padding:3px 2px 5px;box-sizing:border-box;gap:5px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market .card{width:min(100%,calc((100cqh - 2px)*5/7));box-shadow:0 2px 3px #071b2b9c,0 5px 7px #071b2b73}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .market #deck{width:min(calc(100% - 6px),calc((100cqh - 6px)*5/7));transform:translate(-2px,-2px);box-shadow:1px 1px 0 #ced8dd,2px 2px 0 #587183,3px 3px 0 #e2e6e4,4px 4px 0 #52718a,5px 5px 0 #c2d1d9,6px 6px 0 #34516b,7px 8px 5px #061b2ca8}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"][data-action-mode=\"draw\"] .market #deck:not(:disabled){outline:2px solid #ffdc7f;outline-offset:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #tickets{gap:6px;padding:3px 2px 5px;box-sizing:border-box}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #tickets .n-ticket-card{box-shadow:0 2px 4px #071b2ba0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{gap:5px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player{background:linear-gradient(105deg,#092333a8,#0e2a40d9 45%,#102e4299)!important;border:0;border-bottom:2px solid var(--p);border-radius:9px 9px 5px 5px;box-shadow:0 2px 4px #061b2b66;padding:2px 4px 2px 2px;gap:3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player.active{background:linear-gradient(105deg,#253c40dd,#19405be0)!important;outline:1px solid #f3d290;outline-offset:0;border-bottom-color:#f3d290;box-shadow:0 0 7px #f1c77766}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-avatar{flex:0 0 clamp(23px,8vw,36px);width:clamp(23px,8vw,36px);align-items:center;justify-content:center;filter:drop-shadow(0 1px 2px #051928cc)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player .ttr-pinfo>b{text-shadow:0 1px 2px #0009}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-stats{gap:2px;font-size:clamp(7.5px,2.25vw,11px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-stats>span{padding:1px 2px;border-radius:4px;background:#031e2e70;gap:1px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .bm-mini{border:1px solid #a08358;border-radius:3px;background:#e6d8b8;box-shadow:0 2px 5px #15233770}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .bm-main .nordic-city-pin{stroke:#39444a;stroke-width:1.1px;filter:drop-shadow(0 1px 1px #192c39a0)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .bm-main .nordic-city-pin[r=\"5.5\"]{fill:var(--n-pin-fill);stroke:#43535c;stroke-width:1.1px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .bm-main .nordic-city-pin[r=\"6.7\"]{fill:var(--n-pin-fill);stroke:#80531c;stroke-width:1.2px}\n";
style.textContent+="\n/* Art behind interactive components; the front lip is decorative and never captures input. */\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-scene{background-position:center 65%!important}\n@media(orientation:portrait){.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-scene{background-size:100% 100%!important}}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-scene .ttr-actions{background:transparent!important;border:0!important;border-image:none!important;box-shadow:none!important;padding:2px 3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-scene .ttr-actions .status{text-shadow:0 1px 3px #160b05,0 0 5px #160b05;color:#fff3dd}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .ttr-market-panel{position:relative;isolation:isolate}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .ttr-market-panel::before{content:\"\";position:absolute;inset:auto 2px 0;height:82%;background:var(--n-market-tray) center 50%/100% 115% no-repeat;z-index:-1;pointer-events:none}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .market{align-items:end;padding:3px 8px 8px;gap:4px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .market .card,.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .market #deck{align-self:end}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-ticket-mat .ttr-ticket-tray{background:var(--n-ticket-mat) center 48%/100% 167% no-repeat!important;padding:6px 10px!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-ticket-mat #tickets{padding:1px 2px 3px;align-items:center}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-hand-panel{position:relative;isolation:isolate;--rack-height:clamp(24px,5.5dvh,48px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-hand-panel::before,.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-hand-panel::after{content:\"\";position:absolute;left:2px;right:2px;bottom:0;height:var(--rack-height);background:var(--n-hand-rack) center 76%/100% 216% no-repeat;pointer-events:none}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-hand-panel::before{z-index:-1}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-hand-panel::after{z-index:2;clip-path:inset(72% 0 0)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .hand{align-items:flex-end;padding:9px 13px clamp(4px,1dvh,8px);position:relative;z-index:1}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-stack{flex-basis:clamp(36px,calc((100cqw - 26px - var(--groups)*8px)/max(1,var(--groups))),calc((100cqh - 18px)*5/7))}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-hand-empty{align-self:center;text-shadow:0 1px 3px #170b06}\n";
style.textContent+="@media(orientation:portrait){\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .layout{grid-template-rows:minmax(0,1fr) clamp(58px,10dvh,94px) clamp(56px,9dvh,85px) clamp(70px,12dvh,112px) clamp(41px,6.6dvh,62px);padding:0;gap:2px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap{grid-area:1/1;min-width:0;min-height:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top{grid-area:1/1;align-self:start;justify-self:start;width:34%;padding:4px 0 0 5px;z-index:5;pointer-events:none}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top details{pointer-events:auto;width:100%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-brand{width:100%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-brand img{max-height:clamp(30px,5.4dvh,52px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{grid-area:1/1;align-self:start;justify-self:start;margin:clamp(49px,8dvh,72px) 0 0 5px;width:32%;display:flex;flex-direction:column;gap:3px;z-index:4;pointer-events:none}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player{flex:none;width:100%;min-height:clamp(27px,4.5dvh,42px);background:linear-gradient(90deg,#092333b8,#102e4266)!important;pointer-events:auto}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-avatar{width:clamp(18px,6vw,28px);flex-basis:clamp(18px,6vw,28px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-stats{font-size:clamp(7px,2vw,10px);gap:1px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-market-panel{grid-area:2/1}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-ticket-tray{grid-area:3/1}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-dock{grid-area:4/1}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-actions{grid-area:5/1}\n}";
style.textContent+="@media(orientation:portrait){\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .layout{grid-template-rows:minmax(0,1fr) clamp(54px,9dvh,88px) clamp(48px,8dvh,76px) clamp(65px,11dvh,104px) clamp(38px,6dvh,58px);gap:1px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{width:29%;box-sizing:border-box;margin-left:4px;padding-left:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top{padding-top:3px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] #ttrEditionTitle{display:none!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-brand img{width:100%;height:clamp(28px,5dvh,46px);max-height:none;object-position:center}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{margin-top:clamp(33px,5dvh + 5px,51px);gap:2px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player{min-height:clamp(24px,3.6dvh,34px);padding:1px 3px;gap:2px}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-avatar{width:clamp(17px,5vw,25px);flex-basis:clamp(17px,5vw,25px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-stats{font-size:clamp(7px,1.9vw,10px)}\n}";
style.textContent+="@media(orientation:portrait){\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{margin-left:0;padding-left:0}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-brand img{object-position:left center}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player.active{background:transparent!important;box-shadow:none!important;backdrop-filter:none;outline:none;border-radius:0;text-shadow:0 1px 3px #061b2b,0 0 4px #061b2b}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .ttr-stats>span{background:transparent}\n}";
style.textContent+="\n/* Nordic portrait: let the map paint into the top display inset, while keeping controls safe. */\n@media(orientation:portrait){\n.g-ticket-to-ride[data-edition=\"nordic-2007\"]{padding-top:0!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top{margin-top:env(safe-area-inset-top,0px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{margin-top:calc(env(safe-area-inset-top,0px) + clamp(33px,5dvh + 5px,51px))}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .bm-mini{top:calc(4px + env(safe-area-inset-top,0px))}\n}\n";
style.textContent+="@media(orientation:portrait){\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap{overflow:hidden!important;align-self:stretch;justify-self:stretch}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap .board,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap .bm-root,.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap .bm-stage{height:100%!important;max-height:100%!important;min-height:0!important;overflow:hidden!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top{margin:0!important;padding:2px 0 0!important;justify-content:flex-start!important;align-items:flex-start!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-brand{margin:0!important;padding:0!important;text-align:left!important;display:flex!important;justify-content:flex-start!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-brand img{width:100%!important;height:clamp(28px,5dvh,46px)!important;object-position:left top!important;margin:0!important;padding:0!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{margin:clamp(30px,calc(5dvh + 2px),48px) 0 0!important;padding:0!important;align-items:flex-start!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player{margin:0!important;padding-left:0!important;justify-content:flex-start!important}\n}";
style.textContent+="@media(orientation:portrait){.g-ticket-to-ride[data-edition=\"nordic-2007\"] .ttr-top{padding-top:12px!important;margin-left:7px!important}.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{margin-left:7px!important;margin-top:clamp(40px,calc(5dvh + 12px),58px)!important}.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players .player{width:fit-content!important;max-width:100%;border-bottom-width:1px!important;padding-right:4px!important}}.g-ticket-to-ride[data-edition=\"nordic-2007\"] #drawtickets.nordic-fixed{background-color:transparent!important;background-size:contain!important;box-shadow:none!important;outline:none!important}";
style.textContent+="@media(orientation:portrait){.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap{margin-bottom:clamp(12px,2.8dvh,30px)!important;box-sizing:border-box;height:auto!important;min-height:0!important;align-self:stretch!important}}";
style.textContent+="@media(orientation:portrait){.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap{box-sizing:border-box!important;padding-bottom:0!important;margin-bottom:calc(clamp(16px,3.5dvh,32px) - var(--n-hand-extra,0px))!important;min-height:0!important}.g-ticket-to-ride[data-edition=\"nordic-2007\"] .mapwrap .board{box-sizing:border-box!important}}";
style.textContent+="@media(orientation:portrait){.g-ticket-to-ride[data-edition=\"nordic-2007\"] .players{margin-top:clamp(34px,calc(5dvh + 5px),51px)!important}.g-ticket-to-ride[data-edition=\"nordic-2007\"] .layout{--n-hand-extra:clamp(10px,2dvh,18px);grid-template-rows:minmax(0,1fr) clamp(62px,10dvh,96px) clamp(48px,8dvh,76px) calc(clamp(65px,11dvh,104px) + var(--n-hand-extra)) clamp(38px,6dvh,58px)!important;gap:0!important}.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .ttr-market-panel::before{height:100%;inset:0 2px 0;background-size:100% 100%}.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .market{padding:2px 6px 4px}.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-ticket-mat .ttr-ticket-tray{background-size:100% 100%!important;padding:3px 7px!important}.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-hand-panel{--rack-height:clamp(30px,6.5dvh,55px)}.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .hand{padding:3px 8px 3px}}";
style.textContent+="@media(orientation:portrait){\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .ttr-market-panel{margin-top:calc(-1 * clamp(8px,1.7dvh,15px));padding:0 4px!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .ttr-market-panel::before{inset:0 2px;height:100%;background-position:center;background-size:100% 145%}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .market{align-items:center;gap:4px;padding:7px 9px 9px;overflow:visible}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .market .card,.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .market #deck{align-self:center;width:min(calc(100% - 4px),calc((100cqh - 5px)*5/7));height:auto;max-height:100%;aspect-ratio:5/7}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .market #deck{width:min(calc(100% - 9px),calc((100cqh - 9px)*5/7));transform:translate(-2px,-2px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-ticket-mat .ttr-ticket-tray{background-size:100% 146%!important;background-position:center!important;padding:5px 9px!important}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-ticket-mat #tickets{padding:3px 2px 5px;align-items:center}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-ticket-mat #tickets .n-ticket-card{height:100%;max-height:100%;flex:0 0 auto;aspect-ratio:3/2}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-hand-panel{--rack-height:clamp(30px,6.5dvh,55px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .hand{align-items:flex-end;padding:11px 12px clamp(10px,1.5dvh,13px);gap:clamp(5px,1.6vw,14px)}\n.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-hand-rack .ttr-stack{--n-hand-card-height:calc(100cqh - 11px - clamp(10px,1.5dvh,13px));flex-basis:min(calc((100cqw - 40px - (var(--groups) - 1)*clamp(5px,1.6vw,14px))/max(1,var(--groups))),calc(var(--n-hand-card-height)*5/7));min-width:0;max-height:var(--n-hand-card-height)}\n}";
style.textContent+=".g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .ttr-market-panel::before{display:none!important;content:none!important;background:none!important}.g-ticket-to-ride[data-edition=\"nordic-2007\"].has-n-market-tray .ttr-market-panel{margin-top:0!important;background:none!important}";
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
const mapTools=root.querySelector('.ttr-map-tools'),mapToolsTitle=$('ttrEditionTitle'),mapBar=root.querySelector('.mapbar'),mapFoot=root.querySelector('.mapfoot');
function syncActionMode(){root.dataset.actionMode=actionMode||'';$('actionDraw').setAttribute('aria-pressed',String(actionMode==='draw'));$('actionBuild').setAttribute('aria-pressed',String(actionMode==='build'));if(actionMode==='draw')$('status').textContent=s.drawn?'두 번째 열차 카드 선택':'공개 카드 또는 덱 선택';if(actionMode==='build')$('status').textContent='강조된 노선을 선택하세요';if(!actionMode&&human()&&s.phase==='action')$('status').textContent=(s.drawn?'내 차례 · 두 번째 카드 선택':'내 차례 · 행동 선택')+(s.final!==null?' · 마지막 라운드':'')}
function setActionMode(mode){if(!human()||s.phase!=='action')return;const valid=moves().some(a=>a.type===(mode==='draw'?'draw':'claim'));if(!valid)return;const next=actionMode===mode?null:mode;actionMode=next;if(next){previewColor=null;for(const b of $('hand').querySelectorAll('[data-ttr-color]'))b.setAttribute('aria-pressed','false');if(next==='build'&&mapFilter!=='all'){mapFilter='all';$('bm-filter').value='all';mapWidget?.setFilter('all');}}syncActionMode();if(!next)$('status').textContent=s.drawn?'내 차례 · 두 번째 카드 선택':'내 차례 · 행동 선택';board();if(next==='draw')$('market').querySelector('button:not(:disabled)')?.focus({preventScroll:true});else if(next==='build')$('map')?.focus({preventScroll:true})}
$('actionDraw').onclick=()=>setActionMode('draw');$('actionBuild').onclick=()=>setActionMode('build');
let resizeFrame=0;const mapResize=new ResizeObserver(()=>{if(!s||destroyed)return;cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{if(!destroyed&&s)board()})});mapResize.observe(root.querySelector('.board'));
function detail(which){$('detailTitle').textContent=which==='tickets'?'목적지 티켓':'게임 기록';$('detailTickets').hidden=which!=='tickets';$('logPane').hidden=which!=='log';$('detailTickets').replaceChildren();if(which==='tickets'){if(s.mapId==='nordic-2007')$('detailTitle').innerHTML='<span class="n-ticket-deck" aria-hidden="true"></span>목적지 티켓';for(const n of $('tickets').children){const clone=n.cloneNode(true);if(clone.dataset.ticket)clone.onclick=()=>highlightTicket(clone.dataset.ticket);$('detailTickets').append(clone)}}if(!$('detailDialog').open)$('detailDialog').showModal()}
$('detailClose').onclick=()=> $('detailDialog').close();
$('start').onclick=start;$('drawtickets').onclick=()=>act({type:m().rules.firstJourney?'replace-tickets':'tickets'});$('plus').onclick=()=>{if(!dragMaster.active)mapWidget?.zoomBy(1.35)};$('minus').onclick=()=>{if(!dragMaster.active)mapWidget?.zoomBy(1/1.35)};$('fit').onclick=()=>{if(!dragMaster.active)mapWidget?.reset()};$('mapfocus').onclick=()=>{if(focusTicket)highlightTicket(focusTicket)};$('stationButton').onclick=$('actionStation').onclick=()=>{selectedCity=null;mapTools.open=false;station();showAction('station')};$('actionClose').onclick=closeAction;$('actionDialog').addEventListener('cancel',e=>{if(s.phase==='tunnel'&&human())e.preventDefault()});$('ticketDialog').addEventListener('cancel',e=>e.preventDefault());$('actionDialog').addEventListener('click',e=>{if(e.target===$('actionDialog')&&s.phase!=='tunnel')closeAction()});$('tabTickets').onclick=()=>detail('tickets');$('tabLog').onclick=()=>detail('log');for(let id of validMaps(ctx.players.length)){let o=document.createElement('option');o.value=id;o.textContent=TTR_MAPS[id].name;$('edition').append(o)}const editionArt=document.createElement('div');editionArt.className='edition-art';const edIds={'usa-2004':'usa','europe-2005':'europe','nordic-2007':'nordic','first-journey-us':'first-journey'};for(const id of validMaps(ctx.players.length)){let b=document.createElement('button');b.type='button';b.dataset.edition=id;let u=artURL('edition-'+edIds[id]);if(u){let im=new Image();im.src=u;im.alt='';b.append(im)}let label=document.createElement('span');label.textContent=TTR_MAPS[id].name;b.append(label);b.onclick=()=>{$('edition').value=id;syncEdition()};editionArt.append(b)}function syncEdition(){for(const b of editionArt.children)b.setAttribute('aria-pressed',String(b.dataset.edition===$('edition').value))}$('edition').onchange=syncEdition;syncEdition();if([...editionArt.children].some(b=>b.querySelector('img')))root.querySelector('.ttr-choose').append(editionArt);if(host){offs.push(net.onMove((seat,a)=>{if(destroyed||finished||!remote(seat)||!remoteMoveOK(s,seat,a))return false;perform(a,seat);update();return true;}),net.on('lost',()=>{if(!destroyed&&!finished&&s){render();afterRender();schedule();}}),net.on('restored',()=>{if(!destroyed&&!finished&&s){render();afterRender();schedule();}}));}
if(guest){root.querySelector('.ttr-choose').hidden=true;let banner=root.querySelector('.ttr-map-name');banner.hidden=false;banner.textContent='방장 지도 선택 대기';const receive=(v,rev)=>{if(destroyed||finished||lost||!v||rev<=lastRev)return;let initial=!s,prior=!initial&&rev===lastRev+1?ttrFxSnapshot():null;lastRev=rev;s=v;waiting=false;selected=null;selectedCity=null;closeAction();if(initial)enter();else{render();afterRender();if(prior)presentTtr(prior,null,null)}};offs.push(net.on('view',receive),net.on('reject',()=>{if(destroyed||finished||!s)return;waiting=false;render();afterRender();$('status').append(document.createTextNode(' · 행동 거절, 다시 선택'));}),net.on('note',(kind,d)=>{if(destroyed||finished||!s||!d||kind!=='say'||d.seat===meSeat||!ctx.players[d.seat]||typeof d.t!=='string')return;displaySpeech(d.seat,d.t);let el=$('players').children[d.seat];if(el){el.querySelector('.ttr-speech')?.remove();let line=document.createElement('span');line.className='ttr-speech';line.dataset.ttrSpeech=d.seat;line.textContent=d.t;el.append(line)}}),net.on('end',r=>finishNet(r)),net.on('lost',()=>{if(destroyed||finished)return;lost=true;waiting=false;if(s){closeAction();if($('ticketDialog').open)$('ticketDialog').close();render();afterRender()}else banner.textContent='연결 종료';}));if(net.view)receive(net.view,net.rev);}
else if(!host&&ctx.resumeState){s=JSON.parse(JSON.stringify(ctx.resumeState));enter()}return {destroy(){mapResize.disconnect();cancelAnimationFrame(resizeFrame);dragMaster.destroy();mapWidget?.destroy();offs.forEach(f=>f?.());destroyed=true;clearTimeout(timer);try{detachMaterial?.()}catch{};for(let t of speechTimers.values())clearTimeout(t);for(let d of root.querySelectorAll('dialog[open]'))d.close();for(const u of ownedURLs)URL.revokeObjectURL(u);root.remove()}};


}

