"""Build the offline playtest ZIP from an explicit two-file list."""
from zipfile import ZIP_DEFLATED, ZipFile
from build import build, root


def package():
    game = build()
    note = root / '试玩说明.txt'
    output = root / 'dist' / '昨日的我-试玩版.zip'
    output.parent.mkdir(exist_ok=True)
    with ZipFile(output, 'w', compression=ZIP_DEFLATED, compresslevel=9) as archive:
        archive.write(game, game.name)
        text = note.read_text(encoding='utf-8').replace('\n', '\r\n')
        archive.writestr(note.name, text.encode('utf-8-sig'))
    print(output, output.stat().st_size)
    return output


if __name__ == '__main__':
    package()
