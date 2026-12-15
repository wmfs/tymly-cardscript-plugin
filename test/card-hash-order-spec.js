/* eslint-env mocha */

'use strict'

const expect = require('chai').expect
const shasum = require('shasum')
const { serviceClass: CardsService } = require('../lib/components/services/cards')

// Cards can share elements ($tymlyRef), so one card's preprocessor can change another card.
// Each card's shasum must match what's sent, or clients keep a stale copy.
describe('Card hashes', () => {
  function bootWith (cardTemplates, cardPreprocessors) {
    const service = new CardsService()
    service.boot({ blueprintComponents: { cardTemplates, cardPreprocessors } })
    return service.cards
  }

  it('are taken after every preprocessor has run', () => {
    const shared = { type: 'TextBlock', text: 'Before' }

    // test_first_1_0 comes first, so it's hashed before test_second_1_0's preprocessor runs
    const cardTemplates = {
      test_first_1_0: { type: 'AdaptiveCard', body: [shared] },
      test_second_1_0: { type: 'AdaptiveCard', body: [shared] }
    }
    const cardPreprocessors = {
      changeShared: {
        appliesTo: ['test_second_1_0'],
        function: card => { card.body[0].text = 'After' }
      }
    }

    const cards = bootWith(cardTemplates, cardPreprocessors)
    const { shasum: firstHash, ...first } = cards.test_first_1_0

    expect(first.body[0].text).to.equal('After')
    expect(firstHash).to.equal(shasum(first))
  })

  it('are unchanged for cards no preprocessor touches', () => {
    const card = { type: 'AdaptiveCard', body: [{ type: 'TextBlock', text: 'Hello' }] }
    const expected = shasum(JSON.parse(JSON.stringify(card)))

    const cards = bootWith({ test_plain_1_0: card }, {})
    expect(cards.test_plain_1_0.shasum).to.equal(expected)
  })
})
