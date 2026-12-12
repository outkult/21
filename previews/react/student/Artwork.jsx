import React from 'react'
import './artwork.css'

// Prevent the browser's image actions, not the pointer gestures on the
// interactive canvas. Keep selection and menus available for text and forms.
function keepArtwork(event){
  if(event.target.closest('img,svg,canvas,.joint-figure,.imprint,.course'))event.preventDefault()
}
export const artworkEvents={onContextMenuCapture:keepArtwork,onDragStartCapture:keepArtwork}

export default function Artwork({className='',alt='',...props}){
  return <img {...props} alt={alt} draggable="false" className={'ink-drawing '+className}/>
}
