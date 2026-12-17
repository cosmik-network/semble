---
icon: highlighter-line
---

# Annotations

An annotation is a passage of text you highlight on a web page, with an optional note. It lets you save, discuss and connect a specific part of a page as well as the whole link.

## What you can do

* **Highlight.** Save a passage from the page you're reading.
* **Comment.** Add a note to say why it matters.
* **Organize.** Add annotations to collections, alongside your links.
* **Connect.** Link an annotation to other cards with [Connections](connections.md).
* **Share.** Share an annotation's link to show the passage with its Semble context.

## Create an annotation

You can annotate in two places:

* **On any web page**, with the Semble browser extension for [Chrome](https://chromewebstore.google.com/detail/dciebmpcjkmjbcgfdlinfgpjimhhchlg) or [Firefox](https://addons.mozilla.org/en-US/firefox/addon/semble/).
* **In Semble**, by opening a link's [Semble page](semble-page.md) and clicking **Reader** at the top.

Then:

1. Select a passage.
2. Click **Annotate**. The annotation is saved right away.
3. To add a note, click **Add note** in the toolbar that appears. You can also undo the annotation or share it to Bluesky from there.

To add an annotation to a collection with the extension, click the highlighted passage, then click **+**. Choose a collection or create a new one, then click **Update**.

![Annotating a passage with the Semble extension and saving it to a collection](../.gitbook/assets/annotate-with-extension.gif)

{% hint style="info" %}
The first time you create an annotation, you may see a **Reconnect needed** message. Click **Reconnect** to give Semble permission to create annotation records in your personal data repository.
{% endhint %}

## Find annotations

* **Search.** Semble's semantic search covers annotations, whether or not you've organized them into collections.
* **Filter by card type.** On profiles, collections and search results, choose to see links, annotations or both.
* **Semble page.** The **Annotations** tab on a link's Semble page gathers the annotations made on that link.
* **Feed and notifications.** Annotation activity is bundled together to keep things tidy. To hide it from your feed, use the feed filter options.

![Filtering cards by card type on a profile page](../.gitbook/assets/annotation-card-type-filter.gif)

## The annotation page

Every annotation has its own page, just as every link has a Semble page. There you can see:

* related content
* who else saved the same annotation
* the collections it's in
* the connections it's part of

<figure><img src="../.gitbook/assets/image (13).png" alt="Annotation page example"><figcaption></figcaption></figure>

## Map annotations on a canvas

Add annotations to a canvas to map out a complex topic. In this example, passages from several articles are connected to each other and to an essay. See [Canvas mode](canvas-mode.md) to get started.

![Highlighted passages from several articles, connected on a canvas](../.gitbook/assets/annotation-canvas.png)

## Works with Margin

Semble annotations use `at.margin.note`, the existing AT Protocol lexicon created by [Margin](https://margin.at). The two apps are fully interoperable:

* Annotations you've already made in Margin show up in Semble automatically and stay synced.
* Annotations you create in Semble show up in Margin, and vice versa.
* If you use Margin's browser extension, you can keep using it.

As with the rest of your Semble data, annotations are stored in your own repository. See [You control your data](you-control-your-data.md).

## Turn annotations off or customize them

You can choose how much the browser extension shows while you read. For example, if you often select text to keep your place, you can stop the **Annotate** button from popping up.

Open the extension, click the settings icon, then click **Annotations**. Each option can be turned on or off:

| Setting                             | What it controls                                                                                                                                                 |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Annotate on websites**            | Annotating on websites altogether. Turning it off also removes the extension's access to the sites you visit.                                                    |
| **Show when you select text**       | The **Annotate** button that appears when you select text. With it off, you can still annotate: right-click the selected text and choose **Annotate selection**. |
| **Show your annotations on pages**  | Passages you've annotated, marked in yellow.                                                                                                                     |
| **Show other people's annotations** | Passages only other people have annotated, marked in blue.                                                                                                       |

To see which sites you've turned Semble off for, go to **Sites with Semble off** in the extension's settings.

## Learn more

Read the launch post: [Lab Notes #010: Semble Annotations](https://blog.cosmik.network/annotations).
