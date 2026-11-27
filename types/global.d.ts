/// <reference types="@open-dy/vibecoding-sdk-taro/interest-card/types/taro" />

/** 本地图片资源：构建时由 Taro/Vite 产出可打包的地址 */
declare module '*.png' {
  const imageUrl: string
  export default imageUrl
}

declare module '*.jpg' {
  const imageUrl: string
  export default imageUrl
}
