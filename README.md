# Poets in Time

Open `index.html` in a browser. The timeline works directly from the folder without a server. Hazel Hall’s portrait and three covers are bundled; other images and the biography and book links use external sources. If an image is unavailable, the page shows initials for a portrait or a blank book silhouette for a cover.

The year axis starts 70% down the window. Drag it up or down, or focus it and use the arrow keys to resize the sections. The single scrollbar at the bottom moves both sections along the years; each section still scrolls vertically on its own. Select a poet’s name or lifeline to place their portrait, birth date, and dated works below the axis. Works start level with the portrait and show the cover, title, then publication year; when works share space, later entries stack lower. Hover over the name or portrait for both life dates. Use **A−** and **A+** in the bottom-right corner to decrease or increase the text size.

Use **Filter poets** in the top-right toolbar, check the poets to keep, then select **Apply filter**. In filter mode the checkboxes stay at the left edge while you scroll through the years. **Reset filter** restores all poets.

The site uses `Reading List.xlsx`: **Poets** for people and **Reading List** for works. The bands use approximate English-language literary period boundaries from [Boston College Libraries](https://libguides.bc.edu/englishlit/eras). Select a period title to see its characteristics; click outside or press **Escape** to close them. These are reference dates, not classifications of individual poets. The neutral Ancient Greek band keeps Homer on the axis outside those periods. The break compresses the gap before Old English, and band widths before 1837 are adjusted for readability.

Dates known only to the year use the year tick; approximate ranges use their midpoint. A missing birth is plotted at Jan 1, 2000, with no death endpoint. An open-ended lifeline means the end is unrecorded, not that the poet is known to be alive. The workbook does not list personal associations.

The bundled [Hazel Hall portrait](https://commons.wikimedia.org/wiki/File:Hazel_Hall_-_Dec_1922_Shadowland.jpg) appeared in *Shadowland* in December 1922.

After editing the workbook, refresh the local data file:

```sh
python -m pip install openpyxl
python export_data.py
```
