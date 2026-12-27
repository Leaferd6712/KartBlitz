import {host} from './room.ts'
host().on('listening',()=>console.log('KartBlitz rooms on ws://127.0.0.1:8789'))
