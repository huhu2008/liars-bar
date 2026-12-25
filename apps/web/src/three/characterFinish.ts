import type {Object3D} from 'three';
import type {ModelKey} from './models';
import {mountFoxRebuild} from './foxRebuild';
import {mountRogueRebuild} from './rogueRebuild';
import {mountRavenRebuild} from './ravenRebuild';
import {mountMageRebuild} from './mageRebuild';
import {mountFurRebuild} from './furRebuild';

/** 选角和牌桌使用同一份角色装配顺序。所有细节必须在表情及衣物控制器之前卸载。 */
export function mountCharacterFinish(model:Object3D,species:ModelKey,seated:boolean){
 switch(species){
  case 'fox':return mountFoxRebuild(model,seated);
  case 'rogue':return mountRogueRebuild(model,seated);
  case 'raven':return mountRavenRebuild(model);
  case 'mage':return mountMageRebuild(model,seated);
  case 'cat':case 'boar':return mountFurRebuild(model,species,seated);
 }
}
