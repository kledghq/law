# Examples of the API reference

The examples the reference site shows under the exports of
`@kledg/law/valeurs` and `@kledg/law/plan-comptable` whose doc comment has
none (`scripts/docs.mjs`, page `api/`). Each `##` heading names the export
the example is shown under; the build fails on a name the package does not
export. Like the examples of `docs/`, every block is a test
(`test/docs/examples.test.ts`): it must type-check, run, and give the values
its `// =>` comments announce.

## money

```ts
import { cents, money } from '@kledg/law/valeurs'

const price = money(12_345) // 123,45 €, in cents
price // => 12_345n
cents(price) // => 12_345
```

## cents

```ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { cents, date, integer, money } from '@kledg/law/valeurs'

const is = Cgi_219.impotSurLesSocietes({
  dateAppreciationIn: date('2026-12-31'),
  beneficeImposableIn: money(10_000_000),
  chiffreAffairesIn: money(200_000_000),
  dureeExerciceIn: Cgi_219.DureeExercice.MoisEntiers(integer(12)),
  capitalEntierementLibereIn: true,
  detentionPersonnesPhysiquesIn: true,
})
cents(is.impot) // => 2_075_000
```

## date

```ts
import { date, isoDate } from '@kledg/law/valeurs'

const closing = date('2026-12-31')
closing.year // => 2026
isoDate(closing) // => '2026-12-31'
let error = ''
try {
  date('2026-02-30')
} catch (e) {
  error = (e as Error).message
}
error // => 'A date must be a calendar day yyyy-mm-dd, got 2026-02-30'
```

## decimal

```ts
import { decimal, decimalOf, percentOf } from '@kledg/law/valeurs'

const rate = decimal('0.25')
rate.num // => 1n
rate.den // => 4n
percentOf(rate) // => 25
decimalOf(decimal(0.1)) // => 0.1
percentOf(decimal('1/3')) // => 33.333333333
```

## percentOf

```ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { date, percentOf, UNIT } from '@kledg/law/valeurs'

const pv = Cgi_219.tauxPlusValueLongTerme({
  dateAppreciationIn: date('2026-12-31'),
  natureIn: Cgi_219.NatureGain.TitresDeParticipation(UNIT),
})
percentOf(pv.taux) // => 0
percentOf(pv.tauxQuotePart) // => 12
```

## integer

```ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { int, integer } from '@kledg/law/valeurs'

const twelveMonths = Cgi_219.DureeExercice.MoisEntiers(integer(12))
twelveMonths.value // => 12n
int(twelveMonths.value) // => 12
```

## option

```ts
import { absent, option, optional, present } from '@kledg/law/valeurs'

option(null) // => absent
option(5) // => present(5)
optional(present('2026-05-15')) // => '2026-05-15'
optional(absent) // => null
```

## UNIT

```ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { UNIT } from '@kledg/law/valeurs'

const v = Cgi_219.Texte.Cgi219_2026(UNIT)
v.tag // => 'Cgi219_2026'
UNIT // => null
```

## textInForce

```ts
import * as Cgi_219 from '@kledg/law/Cgi_219'
import { textInForce } from '@kledg/law/valeurs'

textInForce(Cgi_219, '2025-06-30')?.version // => 'Cgi219_2023'
textInForce(Cgi_219, '2026-06-30') // => { version: 'Cgi219_2026', text: { source: 'LEGIARTI000053542939', from: '2026-02-21' } }
```

## PCG_ACCOUNT_LIST

```ts
import { PCG_ACCOUNT_LIST, PCG_CLASSES, PCG_OPTIONAL_ACCOUNTS } from '@kledg/law/plan-comptable'

const labels = new Map(PCG_ACCOUNT_LIST)
labels.get('512') // => 'Banques'
PCG_CLASSES.get(Number('512'[0])) // => 'COMPTES FINANCIERS'
PCG_OPTIONAL_ACCOUNTS.has('512') // => false
```

## PCG_OPTIONAL_ACCOUNTS

```ts
import { PCG_ACCOUNT_LIST, PCG_OPTIONAL_ACCOUNTS } from '@kledg/law/plan-comptable'

// The minimal plan of accounts: the accounts of the list not in italics.
const minimal = PCG_ACCOUNT_LIST.filter(([n]) => !PCG_OPTIONAL_ACCOUNTS.has(n))
minimal.some(([n]) => n === '1011') // => false
minimal.some(([n]) => n === '101') // => true
```

## PCG_2019_ACCOUNT_LIST

```ts
import { PCG_2019_ACCOUNT_LIST } from '@kledg/law/plan-comptable'

PCG_2019_ACCOUNT_LIST.filter((a) => a.from2021).map((a) => a.account) // => ['4786', '4787', '524']
const abrege = PCG_2019_ACCOUNT_LIST.filter((a) => a.style === 'bold')
abrege.some((a) => a.account === '101') // => true
```
