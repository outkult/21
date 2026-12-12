// Keep a Russian quantity with the first word of the phrase it counts.
const count = /^(?:\d+|один|одна|одно|одну|два|две|три|четыре|пять|шесть|семь|восемь|девять|десять|одиннадцать|двенадцать|тринадцать|четырнадцать|пятнадцать|шестнадцать|семнадцать|восемнадцать|девятнадцать|двадцать|тридцать|сорок|пятьдесят|шестьдесят|семьдесят|восемьдесят|девяносто|сто|двух|тр[её]х|четыр[её]х|пяти|шести|семи|восьми|девяти|десяти|двенадцати)$/iu
const connector = /^(?:и|или|а|но|в|во|к|ко|до|по|от|из|на|под|над|с|со|у|без|при|между|через|для|не)$/iu

export function keepCountsTogether(text, lang) {
  if (lang !== 'ru') return text
  return text.replace(/([\p{L}\p{N}_]+)(\*\*)? +(?=(?:\*\*)?([а-яё]+))/giu,
    (spaceAfterWord, word, emphasis, next) =>
      count.test(word) && !connector.test(next) ? word + (emphasis || '') + '\u00a0' : spaceAfterWord)
}
