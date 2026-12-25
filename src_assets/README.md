# 원본 그림 보관
게임(아티팩트)은 파일 수가 512개까지라, 스프라이트는 앞·뒤를 한 장(192x96)으로 합친 `assets/sprites/<키>.png`만 씀.
여기 `sprites/front`, `sprites/back`은 합치기 전 원본(96x96). 새 포켓몬을 넣을 때 여기에 원본을 넣고
`python3 tools/sheets.py src_assets/sprites assets/sprites` 로 합본을 다시 만듦.
전설·이로치 그림도 나중에 쓸 수 있게 여기 그대로 둠.
