import {icon} from './icons.js'

// Shared by the campaign dialogs and the nested slot confirmation.
export function jadeHeading(title,caption=''){
  return `<header class="jade-heading">
    <h2${title.length>5?' class="long-title"':''}><span>${title}</span></h2>${caption?`<p>${caption}</p>`:''}
  </header>`
}

export function metrics(items){
  return '<dl class="metrics">'+items.map(([symbol,label,value])=>
    `<div><dt>${icon(symbol)}${label}</dt><dd>${value}</dd></div>`).join('')+'</dl>'
}
