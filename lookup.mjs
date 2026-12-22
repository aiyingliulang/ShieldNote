import {mixed} from './network.mjs'
try {
 const data=await mixed(process.argv[2])
 process.send(data,()=>process.exit(0))
}catch{process.exit(1)}
