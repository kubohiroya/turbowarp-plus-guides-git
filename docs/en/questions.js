// SPDX-License-Identifier: MPL-2.0
window.gitQuestions=(()=>{
    // Key each question by lesson slug, not its position in the list.
    const questions = {
        repository:['How do you get ready to keep the first version with Git?','Open a copy with Git turned on','Go on working in the original project','After you save the copy, choose "Open the saved copy" to move to the one where you make the history.'],
        snapshot:['You saved the project. Did the Git history grow, too?','It grows when you commit','It always grows each time you save','Saving updates the project you\'re working on. Committing leaves it in the history.'],
        diff:['You changed the number of stars from 5 to 6. Where do you look for changes you didn\'t mean to make?','The diff between before and after','The title of the project','When you compare before and now, you also find other changes, such as the gap.'],
        stage:['You changed the count and the gap for different reasons. How do you record just the count?','Choose only the change to the count, and commit','Choose everything, and write only "count"','Make the changes you record match the reason.'],
        history:['How do you find yesterday\'s fix among versions with similar names?','Compare the descriptions and the diffs','Just choose the latest version','Besides what was fixed, the ID also tells you which version it is.'],
        'history-intro':['How do you see how it used to move, without changing the project now?','"Open This Version"','"Restore This Version"','First check how it moves on another screen, then decide whether to go back.'],
        recovery:['You restored B from C. What about the record of C?','It stays, and a record of the restore is added after it','The record of C is gone','Protect the changes you\'re working on, then compare the history before and after the restore.'],
        branch:['How do you try a new effect and keep the main line?','Make a trial branch from the starting version','Change only the name of the main line','With a branch, the records of the trial go on separately from the main line.'],
        merge:['You\'re merging the trial into the main line. Which side receives it?','The main line','The trial branch','Check where you\'re merging into, then choose the branch to merge.'],
        conflict:['Two people changed the same place, and there\'s a conflict. What do you do?','Check what both people meant, then resolve it','Always keep the newer one','Even in the same place, the reasons for the changes may differ.'],
        clone:['Where can you tell where a working copy sends to?','The URL with the owner and the repository name','The project\'s name alone','Even if projects share a name, it\'s a different place when the owner is different.'],
        remote:['How do you get your commit to a friend?','Check where it goes, then push','Just save it on your device','A push sends the record to the remote, and your friend gets the change from there.'],
        'pr-review':['What makes a review comment useful?','Say where, what really happened and what you expected','Say only that it was odd','When the other person can see the same thing happen, it\'s easier to compare after the fix, too.'],
        'pr-merge':['A fix was added after the approval. What do you look at before merging?','The latest diff, and the state of the checks and approval','Only the approval from before the fix','See whether the version that was checked is the one you merge.'],
        'publish-safely':['What if you find secret information in the history?','Stop publishing and talk to the administrator','Delete it from the latest version and publish right away','It stays in earlier records, too. Ask about canceling it and having a new one made.'],
        'story-tour':['Which one do you remake with a new ending?','Your group\'s practice project','Pura and Moko\'s lesson itself','Keep the place where you read the lesson apart from the place where you edit the project.'],
        'story-home':['How do you make sure two people in a group have the same starting version?','Compare the group\'s remote and the commit IDs','Compare only the names of the two folders','The content can differ even with the same project name. Perform it and compare the results, too.'],
        'story-lines':['You changed just one line, but the script\'s byte count and integrity value changed, too. Why?','They were updated automatically to match the script','Someone else must have rewritten them','Tell the real change to the line apart from the information that\'s updated automatically.'],
        'story-assets':['You changed the backdrop. What do you look at besides the diff?','Perform it to check the scene change and the timing of the sound','Check only how many lines changed','Pictures and sounds change how it feels. Look up the sources and terms of use, too.'],
        'story-issues':['Which condition for finishing can people other than the one doing it judge, too?','At the end, the box is closed and there\'s no smoke','Make the ending better','When you write the scene and a change you can see, others can check the same condition.'],
        'story-ending':['How do you get ready to compare the original ending and the new one?','Remake it on another branch from the same starting version','Delete the history of the original ending','If you keep the original project, you can compare the effect of the change under the same conditions.'],
        'story-review':['Urashima says it goes home, but smoke comes out of the box. How do you check after the fix?','Get the fixed version and perform it to the end','Look again at the screen of the first proposal','Look at the new version to see whether the place you commented on is really fixed.'],
        'story-conflict':['After a conflict is resolved, how do both people\'s projects match, too?','Both get the merged version and perform it','It\'s done when one of them saves','Even when the main line changes, each person has to update their own copy.'],
        'story-checks':['If the checks pass, is the timing of the sound right, too?','Perform it to check the order and the volume','If they pass, it\'s always right','Check separately that the file is there and that it\'s easy to hear.'],
        'story-publish':['After an update, how do you find the version performed at the festival?','Compare the festival\'s tag with the commit ID','Look only at the public URL now','The content is updated even at the same address. Use the tag to find that day\'s version.']
    };
    const followups = {
        'repository': [
            ["You opened the history in the copy, and it has 0 records. Did it fail?", "You haven't made the first record yet", "It must be saved in the wrong place", "Right after you turn Git on, you're just ready to make the first commit."],
            ["You chose to go on with the original project. What about the copy?", "It's where you saved it, so you can open it again", "It was canceled automatically", "What you choose after saving is just which one to edit."]
        ],
        'snapshot': [
            ["You recorded the version with 5, and saved the project with 6. What's at the top of the history?", "Still 5", "It changes to 6", "The history keeps what was there when you committed."],
            ["You want to keep the original file and give a new one another name. Which do you use?", "Save a copy", "Overwrite the original file", "With a copy, you can choose a place other than the original."]
        ],
        'diff': [
            ["The diff shows \"− gap 60\" and \"+ gap 50\". What's the value now?", "50", "60", "− is the value before the change, and + is the value after."],
            ["You were asked to add one star, but the gap got smaller, too. What's next?", "Put the gap back and compare again", "The count is right, so record it as it is", "Look once more to see that only the change you meant is left."]
        ],
        'stage': [
            ["Which description is easy to find later?", "Add one star to reach the goal", "Fixed various things", "When you write both the purpose and the change, you can find it among similar records."],
            ["The numbers in the diff are right. How do you check that the stars reach the goal?", "Run it with the G key", "Read the name of the commit again", "Check both the values in the code and the result on the screen."]
        ],
        'history': [
            ["B has 6, and C has 6, too. Only the gap changed. How do you find the version where the count went up?", "Compare B with A, just before it", "Open only C once more", "Find the pair of the version just after it went up and the one just before."],
            ["You read earlier code and closed it. What about the code now?", "It's the same", "It becomes the earlier version", "Looking doesn't change the version you're working on."]
        ],
        'history-intro': [
            ["It's C now. You ran B in a separate player and closed it. What now?", "You're editing C", "You're editing B", "Tell the player apart from the editing screen."],
            ["How do you put B, which you tried, into your working copy, too?", "Protect your work, then \"Restore This Version\"", "Choose \"Open This Version\" once more", "Check what you're restoring to and any unsaved changes, then go back."]
        ],
        'recovery': [
            ["You want to restore, but your work isn't saved. What do you do first?", "Protect the work you're doing", "Go ahead with the restore", "The history alone can't save work that hasn't been recorded."],
            ["You want to keep the count at 6 and put only the gap back to 60. The confirmation shows 5. What do you do?", "Cancel, and choose the version again", "The gap is right, so go ahead", "If there's a change you don't mean, stop before you confirm."]
        ],
        'branch': [
            ["You just committed on the trial branch. What about the main line?", "It's still at the earlier version", "The same change goes in automatically", "The record moves on along the branch you're working on."],
            ["What tells you which branch you're on now?", "HEAD, which points to the current branch", "The name of the longest branch", "HEAD in this graph shows where you're working now."]
        ],
        'merge': [
            ["The main line hasn't moved since the branch was made. What does a fast-forward do?", "It moves the end of the main line to the end of the trial", "It always deletes both versions", "When the trial comes right after the main line, its end can just move along."],
            ["Why does merge commit M have two parents?", "It joined two histories that went on separately", "The same work was saved twice", "You can follow each change from its own parent."]
        ],
        'conflict': [
            ["You can't agree on which number to keep. What do you do?", "Cancel the merge and talk it over", "Record it with the conflict markers", "If you cancel, you go back to before the merge and can think again."],
            ["Once the conflict markers are gone, is it OK not to run it?", "Run it, and check that it does what you agreed on", "Without markers, it's always right", "Even without markers, code you didn't mean may be left."]
        ],
        'clone': [
            ["A friend only saved a change on their device. Does it reach your clone, too?", "It doesn't", "It does right away", "Working copies are separate. It's sent to the remote first, and then you receive it."],
            ["You want to start work with the history. Which do you choose?", "Clone the repository", "Get only the latest files", "With a clone, you get the history, too."]
        ],
        'remote': [
            ["You only got it with fetch. Is it in the branch you're working on?", "You still need to merge it", "It's always in", "Compare the state of the remote you got with your own branch."],
            ["Both of you recorded different changes, and your push was stopped. What's first?", "Get the changes and check where the histories split", "Overwrite the other person's change", "Look at your friend's history, and think about how to keep both."]
        ],
        'pr-review': [
            ["You propose the trial stars into the main line. What's the base, the side that receives it?", "main", "stars", "head is the branch with the changes, and base is the branch that receives them."],
            ["You just made a proposal. What about the main line?", "It doesn't change until you merge", "It's replaced by the trial right away", "There's time to read the proposal and check it."]
        ],
        'pr-merge': [
            ["It's approved, but a required check failed. What do you do?", "Wait for a fix and a new check", "Merge it, because it's approved", "Read what failed, and check the fixed version."],
            ["It's merged on the remote. How do you try it on your own main?", "Protect your work, then update", "Just save it on your device", "Merging on the remote and updating your copy are separate steps."]
        ],
        'publish-safely': [
            ["You added a tracked file to .gitignore. What about earlier versions?", "You can still read it there", "They're all gone", "Setting Git to ignore untracked files doesn't remove earlier records."],
            ["You wrote the authors of the assets. Can you publish a project that's only for the group?", "Also check that you're allowed to show it to everyone", "You can, if you write the authors' names", "Check both the terms of use of the assets and the group's permission."]
        ],
        'story-tour': [
            ["In the starting version, in which scene is someone asked not to open the box?", "The Princess, at Dragon Castle", "Urashima, on the beach", "Look at the first scene again: where was the promise made, and who made it?"],
            ["How do you compare the endings of the finished sample and the starting version?", "Compare the last words and the picture of the box", "Look only at the title", "The staging and the ending can change even with the same project name."]
        ],
        'story-home': [
            ["Your group remakes a project and keeps the original. Where do you send it?", "The group's repository you're allowed to use", "The original author's repository", "Check the owner and the remote as a pair."],
            ["The starting version is the same, but a picture is missing. What do you look at next?", "Whether the asset file is there", "The color of the folder", "It can only be performed when all the assets the script refers to are there."]
        ],
        'story-lines': [
            ["You changed just one line. Why look at the next scene, too?", "To find changes you didn't mean", "To add more commits", "Check that the answers and staging that follow haven't changed."],
            ["You went back to A only in the copy. What's the latest record in the original project?", "B, with the change", "The restored version R", "You restored only the copy. Perform the two projects separately and check."]
        ],
        'story-assets': [
            ["You changed the backdrop and the sound. How do you find out the effect of the sound alone?", "Switch the sound with the same backdrop", "Change the backdrop and the sound at the same time", "When you change one thing at a time, it's easier to explain the difference."],
            ["If you record just the name of an asset, can your friends play it, too?", "The real file it refers to is needed, too", "If the name matches, it always plays", "Get another copy from the remote and check."]
        ],
        'story-issues': [
            ["Two people edit the same scene. What do you decide before starting?", "The order, and who checks", "Only the file name once it's finished", "Get the earlier change first, then start the next work."],
            ["Why do you write the reason in the group's issue?", "To share why the change is needed", "To make it longer", "Even if someone else takes over, they can follow why it was decided."]
        ],
        'story-ending': [
            ["The line says it goes home, but there's smoke. What do you look at next?", "The last costume", "The title of the project", "The pose with the open box may still be the one named there."],
            ["If you make two branches, can the audience choose the ending along the way, too?", "The script needs a choice and where it leads", "They can choose automatically", "The branches the makers switch and the choices the audience uses are different things."]
        ],
        'story-review': [
            ["Which comment lets the other person see the same thing?", "In the proposed version, smoke comes out in the last picture on the beach", "It's somehow not right", "Tell the version, the scene and the movement you saw."],
            ["Can you approve it from the diff of the lines alone?", "Perform it, and look at how it goes with the pictures, too", "It's enough if the words are right", "The new words may not match a picture that didn't change."]
        ],
        'story-conflict': [
            ["How do you keep both ideas when lines are in conflict?", "Ask what each one is for, and put them into one line", "Use the longer one", "Decide by whether you can explain the purpose of both."],
            ["What do you check before you record the resolved conflict?", "Leftover conflict markers, and the script's syntax", "Only the date the file was updated", "If you remove too many symbols along with the markers, the script can't be read."]
        ],
        'story-checks': [
            ["A check stopped because an asset is missing. What do you look at first?", "The log and the path of the check that failed", "The screen of another version that passed", "Look for the name and the place of the missing file."],
            ["Which result do you check after you record the fix?", "The new check of the fixed version", "The pass from before the fix", "Match the ID of the version on the result, too."]
        ],
        'story-publish': [
            ["You can't confirm that you're allowed to publish to everyone. What do you do?", "Try it only inside the group, where it's allowed", "Publish it first, then ask", "Check who it may go to before you release it."],
            ["An update had a problem. What do you do after you go back to the earlier version?", "Get it again from where it's released, and perform it", "It's done once your own copy is fixed", "Check that the fixed version reaches the people watching, too, and write down how to keep it from happening again."]
        ],
    };
    return u=>[questions[u.unit],...followups[u.unit]];
})();
